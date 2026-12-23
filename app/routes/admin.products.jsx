import { useState, useEffect, useMemo } from "react";
import { useOutletContext } from "react-router";
import { getProducts, getCategories, createProduct, updateProduct, deleteProduct, formatPrice } from "../catalog";
import Icon from "../components/admin/Icon";
import { FileField, ImageField } from "../components/admin/UploadField";
import {
  CARD, DeleteDialog, EmptyState, FormDialog, IconButton, ListCount, ListSkeleton, LoadError, PageHeader, PRIMARY,
  SearchBox, SECONDARY, Select, SelectField, TABLE, TD, TextField, TH,
} from "../components/admin/ui";
import { useSettings } from "../context/settings";
import { compressImage, dataUrlBytes, formatBytes, MAX_IMAGE_BYTES, readFileAsDataUrl } from "../utils/images";
import { useAddLink } from "../utils/useAddLink";

export const meta = () => [{ title: "Products - Admin" }];

// Must match MAX_PRODUCT_FILE_BYTES in
// ouroboros-printables-backend/src/utils/files.js. Files are stored inside a
// MongoDB document, which is capped at 16 MB. Preview images are shrunk in the
// browser instead (see utils/images.js).
const MAX_FILE_BYTES = 10 * 1024 * 1024;

const idOf = (item) => item._id || item.id || item.slug;
const byTitle = (a, b) => String(a.title).localeCompare(String(b.title));

function ProductForm({ product, categories, defaultCategoryId, currency, onClose, onSaved }) {
  const [title, setTitle] = useState(product?.title || "");
  const [description, setDescription] = useState(product?.description || "");
  const [price, setPrice] = useState(product?.price ?? "");
  const [categoryId, setCategoryId] = useState(product?.categoryId || defaultCategoryId);
  const [image, setImage] = useState(product?.image || "");
  // The API never sends the stored file back. An empty fileData with a
  // fileName means "keep the file that is already uploaded".
  const [fileData, setFileData] = useState("");
  const [fileName, setFileName] = useState(product?.fileName || "");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isReadingImage, setIsReadingImage] = useState(false);

  const handleFile = async (file) => {
    if (file.size > MAX_FILE_BYTES) {
      setError(`"${file.name}" is too large. Product files can be up to 10 MB.`);
      return;
    }
    setError("");
    try {
      setFileData(await readFileAsDataUrl(file));
      setFileName(file.name);
    } catch (err) {
      console.error("Failed to read file", err);
      setError(`"${file.name}" couldn't be read. Please choose it again.`);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSaving(true);
    try {
      // Also shrinks a large image saved before compression existed.
      const finalImage = image ? await compressImage(image) : image;
      if (finalImage?.startsWith("data:") && dataUrlBytes(finalImage) > MAX_IMAGE_BYTES) {
        throw new Error(
          `The image is still ${formatBytes(dataUrlBytes(finalImage))} after making it smaller. ` +
            `Please use one under ${formatBytes(MAX_IMAGE_BYTES)}.`
        );
      }
      const fields = {
        title,
        description,
        price: parseFloat(price),
        categoryId,
        image: finalImage,
        // null removes the stored file; an unchanged name keeps it
        fileName: fileName || null,
      };
      // Only send file contents when a new file was picked
      if (fileData) fields.fileData = fileData;
      const saved = product ? await updateProduct(idOf(product), fields) : await createProduct(fields);
      onSaved(saved.product);
    } catch (err) {
      setError(err.message || "The product couldn't be saved. Please try again.");
      setIsSaving(false);
    }
  };

  return (
    <FormDialog
      title={product ? "Edit product" : "Add product"}
      submitLabel={product ? "Save changes" : "Add product"}
      busy={isSaving || isReadingImage}
      busyLabel={isReadingImage ? "Reading image…" : undefined}
      error={error}
      wide
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-6">
        <div className="space-y-4">
          <TextField label="Name" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <SelectField label="Category" required value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="" disabled>Choose a category</option>
            {categories.map((category) => (
              <option key={idOf(category)} value={idOf(category)}>{category.title}</option>
            ))}
          </SelectField>
          <TextField label={`Price (${currency})`} type="number" inputMode="decimal" step="0.01" min="0" required value={price} onChange={(e) => setPrice(e.target.value)} />
          <TextField label="Description" required rows={5} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="space-y-4">
          <FileField
            label="File customers download"
            hint="PDF, ZIP and others, up to 10 MB"
            name={fileName}
            note={fileData ? "Uploaded when you save" : "Uploaded"}
            onFile={handleFile}
            onRemove={() => {
              setFileData("");
              setFileName("");
            }}
          />
          <ImageField
            label="Image (optional)"
            hint="Without one, the category's image is shown"
            value={image}
            onChange={setImage}
            onError={setError}
            onBusy={setIsReadingImage}
          />
        </div>
      </div>
    </FormDialog>
  );
}

export default function AdminProducts() {
  const { notify } = useOutletContext();
  const { currency } = useSettings();
  const wasAskedToAdd = useAddLink();
  const [products, setProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [hasFailed, setHasFailed] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState("");
  // The open form: { product }, without a product to add a new one.
  const [form, setForm] = useState(wasAskedToAdd ? {} : null);
  const [toDelete, setToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Products and categories are loaded once, in parallel. Saves and deletes
  // update the list from the API's response instead of reloading it, and the
  // category filter and search work in the browser, so they're instant.
  const loadAll = async () => {
    setHasFailed(false);
    try {
      const [allProducts, allCategories] = await Promise.all([getProducts({ fresh: true }), getCategories({ fresh: true })]);
      setProducts(allProducts);
      setCategories(allCategories);
    } catch (err) {
      console.error(err);
      setHasFailed(true);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const categoryOf = (product) => categories.find((category) => idOf(category) === product.categoryId);

  const visibleProducts = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return (products || []).filter(
      (product) =>
        (!activeCategory || product.categoryId === activeCategory) &&
        (!term || [product.title, product.description].some((field) => String(field || "").toLowerCase().includes(term)))
    );
  }, [products, searchTerm, activeCategory]);

  const handleSaved = (saved) => {
    setProducts((prev) => [...(prev || []).filter((product) => idOf(product) !== saved._id), saved].sort(byTitle));
    notify(form.product ? "Product saved" : "Product added");
    setForm(null);
  };

  const askToDelete = (product) => {
    setDeleteError("");
    setToDelete(product);
  };

  const handleDelete = async () => {
    setDeleteError("");
    setIsDeleting(true);
    try {
      await deleteProduct(idOf(toDelete));
      setProducts((prev) => prev.filter((product) => product !== toDelete));
      setToDelete(null);
      notify("Product deleted");
    } catch (err) {
      setDeleteError(err.message || "The product couldn't be deleted. Please try again.");
    }
    setIsDeleting(false);
  };

  const addButton = (
    <button type="button" onClick={() => setForm({})} className={PRIMARY}>
      <Icon name="plus" size={16} />
      Add product
    </button>
  );

  let content;
  if (hasFailed) {
    content = <LoadError onRetry={loadAll}>The products couldn't be loaded.</LoadError>;
  } else if (!products) {
    content = <ListSkeleton />;
  } else if (products.length === 0) {
    content = (
      <div className={CARD}>
        <EmptyState icon="products" title="No products yet" action={addButton}>
          Add your first product with a name, a price and the file customers download.
        </EmptyState>
      </div>
    );
  } else {
    content = (
      <div className={`${CARD} overflow-hidden`}>
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
          <SearchBox label="Search products" value={searchTerm} onChange={setSearchTerm} />
          <div className="w-full sm:w-56">
            <Select aria-label="Show category" value={activeCategory} onChange={(e) => setActiveCategory(e.target.value)}>
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={idOf(category)} value={idOf(category)}>{category.title}</option>
              ))}
            </Select>
          </div>
          <ListCount shown={visibleProducts.length} total={products.length} one="product" many="products" className="sm:ml-auto" />
        </div>
        {visibleProducts.length === 0 ? (
          <div className="border-t border-primary-200">
            <EmptyState
              icon="search"
              title="No matching products"
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm("");
                    setActiveCategory("");
                  }}
                  className={SECONDARY}
                >
                  Show all products
                </button>
              }
            >
              Try another word or category.
            </EmptyState>
          </div>
        ) : (
          <table className={`${TABLE} border-t border-primary-200`}>
            <thead>
              <tr>
                <th scope="col" className={TH}>Product</th>
                <th scope="col" className={`${TH} hidden md:table-cell`}>Category</th>
                <th scope="col" className={`${TH} hidden text-right md:table-cell`}>Price</th>
                <th scope="col" className={TH}><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-primary-100">
              {visibleProducts.map((product) => {
                const category = categoryOf(product);
                const price = formatPrice(product.price, currency);
                return (
                  <tr key={idOf(product)} className="hover:bg-primary-50">
                    <td className={TD}>
                      <div className="flex items-center gap-3">
                        <img
                          src={product.image || category?.image || "/db-images/1.jpeg"}
                          alt=""
                          className="h-12 w-12 shrink-0 rounded-lg border border-primary-200 bg-primary-100 object-cover"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold wrap-anywhere">{product.title}</p>
                          <p className="mt-0.5 hidden text-label font-normal text-primary-600 wrap-anywhere md:line-clamp-1">{product.description}</p>
                          <p className="mt-0.5 text-label font-normal text-primary-600 md:hidden">
                            <span className="font-medium tabular-nums text-primary-900">{price}</span> · {category?.title || product.categoryId}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className={`${TD} hidden text-primary-700 md:table-cell`}>{category?.title || product.categoryId}</td>
                    <td className={`${TD} hidden text-right font-medium tabular-nums md:table-cell`}>{price}</td>
                    <td className={`${TD} w-px`}>
                      <div className="flex justify-end">
                        <IconButton icon="edit" label={`Edit ${product.title}`} onClick={() => setForm({ product })} />
                        <IconButton icon="trash" danger label={`Delete ${product.title}`} onClick={() => askToDelete(product)} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    );
  }

  return (
    <>
      <PageHeader title="Products" description="The files you sell, with their prices and images.">
        {products?.length > 0 && addButton}
      </PageHeader>
      {content}
      {form && (
        <ProductForm
          product={form.product}
          categories={categories}
          defaultCategoryId={activeCategory}
          currency={currency}
          onClose={() => setForm(null)}
          onSaved={handleSaved}
        />
      )}
      {toDelete && (
        <DeleteDialog title={`Delete ${toDelete.title}?`} busy={isDeleting} error={deleteError} onClose={() => setToDelete(null)} onDelete={handleDelete}>
          Customers who bought it can no longer download it. This can't be undone.
        </DeleteDialog>
      )}
    </>
  );
}
