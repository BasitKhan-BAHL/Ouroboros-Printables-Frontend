import { useState, useEffect, useMemo } from "react";
import { useOutletContext } from "react-router";
import { getCategories, createCategory, updateCategory, deleteCategory } from "../catalog";
import Icon from "../components/admin/Icon";
import { ImageField } from "../components/admin/UploadField";
import {
  CARD, DeleteDialog, EmptyState, FormDialog, IconButton, ListCount, ListSkeleton, LoadError, PageHeader, PRIMARY,
  SearchBox, SECONDARY, TABLE, TD, TextField, TH,
} from "../components/admin/ui";
import { compressImage, dataUrlBytes, formatBytes, MAX_IMAGE_BYTES } from "../utils/images";
import { useAddLink } from "../utils/useAddLink";

export const meta = () => [{ title: "Categories - Admin" }];

const idOf = (category) => category._id || category.slug;

function CategoryForm({ category, onClose, onSaved }) {
  const [slug, setSlug] = useState(category ? idOf(category) : "");
  const [title, setTitle] = useState(category?.title || "");
  const [description, setDescription] = useState(category?.description || "");
  const [image, setImage] = useState(category?.image || "");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isReadingImage, setIsReadingImage] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!image) {
      setError("Add an image first. Every category needs one.");
      return;
    }
    setError("");
    setIsSaving(true);
    try {
      // Also shrinks a large image saved before compression existed.
      const finalImage = await compressImage(image);
      if (finalImage.startsWith("data:") && dataUrlBytes(finalImage) > MAX_IMAGE_BYTES) {
        throw new Error(
          `This image is still ${formatBytes(dataUrlBytes(finalImage))} after making it smaller. ` +
            `Please use one under ${formatBytes(MAX_IMAGE_BYTES)}.`
        );
      }
      const fields = { title, description, image: finalImage };
      const saved = category
        ? await updateCategory(idOf(category), fields)
        : await createCategory({ _id: slug.trim() || undefined, ...fields });
      onSaved(saved.category);
    } catch (err) {
      setError(err.message || "The category couldn't be saved. Please try again.");
      setIsSaving(false);
    }
  };

  return (
    <FormDialog
      title={category ? "Edit category" : "Add category"}
      submitLabel={category ? "Save changes" : "Add category"}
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
          <TextField label="Description" required rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
          <TextField
            label={category ? "Page address" : "Page address (optional)"}
            hint={category ? "This can't be changed." : "The last part of the page's link. Leave it empty to make it from the name. It can't be changed later."}
            disabled={!!category}
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase().trim())}
          />
        </div>
        <ImageField label="Image" hint="JPG, PNG or WebP, best at 4:3" value={image} onChange={setImage} onError={setError} onBusy={setIsReadingImage} />
      </div>
    </FormDialog>
  );
}

export default function AdminCategories() {
  const { notify } = useOutletContext();
  const wasAskedToAdd = useAddLink();
  const [categories, setCategories] = useState(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  // The open form: { category }, without a category to add a new one.
  const [form, setForm] = useState(wasAskedToAdd ? {} : null);
  const [toDelete, setToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Loaded once. Saves and deletes update this list from the API's response
  // instead of reloading everything, and search filters it in the browser.
  const loadCategories = async () => {
    setHasFailed(false);
    try {
      setCategories(await getCategories({ fresh: true }));
    } catch (err) {
      console.error(err);
      setHasFailed(true);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const visibleCategories = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term || !categories) return categories || [];
    return categories.filter((category) =>
      [category.title, category.description, idOf(category)].some((field) => String(field || "").toLowerCase().includes(term))
    );
  }, [categories, searchTerm]);

  const handleSaved = (saved) => {
    setCategories((prev) => {
      const others = (prev || []).filter((category) => idOf(category) !== saved._id);
      return [...others, saved].sort((a, b) => a.title.localeCompare(b.title));
    });
    notify(form.category ? "Category saved" : "Category added");
    setForm(null);
  };

  const askToDelete = (category) => {
    setDeleteError("");
    setToDelete(category);
  };

  const handleDelete = async () => {
    setDeleteError("");
    setIsDeleting(true);
    try {
      await deleteCategory(idOf(toDelete));
      setCategories((prev) => prev.filter((category) => category !== toDelete));
      setToDelete(null);
      notify("Category deleted");
    } catch (err) {
      setDeleteError(err.message || "The category couldn't be deleted. Please try again.");
    }
    setIsDeleting(false);
  };

  const addButton = (
    <button type="button" onClick={() => setForm({})} className={PRIMARY}>
      <Icon name="plus" size={16} />
      Add category
    </button>
  );

  let content;
  if (hasFailed) {
    content = <LoadError onRetry={loadCategories}>The categories couldn't be loaded.</LoadError>;
  } else if (!categories) {
    content = <ListSkeleton />;
  } else if (categories.length === 0) {
    content = (
      <div className={CARD}>
        <EmptyState icon="categories" title="No categories yet" action={addButton}>
          Categories group your products in the shop. Add one first, then add products to it.
        </EmptyState>
      </div>
    );
  } else {
    content = (
      <div className={`${CARD} overflow-hidden`}>
        <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
          <SearchBox label="Search categories" value={searchTerm} onChange={setSearchTerm} />
          <ListCount shown={visibleCategories.length} total={categories.length} one="category" many="categories" />
        </div>
        {visibleCategories.length === 0 ? (
          <div className="border-t border-primary-200">
            <EmptyState
              icon="search"
              title="No matching categories"
              action={<button type="button" onClick={() => setSearchTerm("")} className={SECONDARY}>Clear search</button>}
            >
              Nothing matches “{searchTerm.trim()}”.
            </EmptyState>
          </div>
        ) : (
          <table className={`${TABLE} border-t border-primary-200`}>
            <thead>
              <tr>
                <th scope="col" className={TH}>Category</th>
                <th scope="col" className={`${TH} hidden md:table-cell`}>Page address</th>
                <th scope="col" className={TH}><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-primary-100">
              {visibleCategories.map((category) => (
                <tr key={idOf(category)} className="hover:bg-primary-50">
                  <td className={TD}>
                    <div className="flex items-center gap-3">
                      <img src={category.image} alt="" className="h-12 w-12 shrink-0 rounded-lg border border-primary-200 bg-primary-100 object-cover" />
                      <div className="min-w-0">
                        <p className="font-semibold wrap-anywhere">{category.title}</p>
                        <p className="mt-0.5 line-clamp-1 text-label font-normal text-primary-600 wrap-anywhere">{category.description}</p>
                      </div>
                    </div>
                  </td>
                  <td className={`${TD} hidden text-primary-700 md:table-cell`}>{idOf(category)}</td>
                  <td className={`${TD} w-px`}>
                    <div className="flex justify-end">
                      <IconButton icon="edit" label={`Edit ${category.title}`} onClick={() => setForm({ category })} />
                      <IconButton icon="trash" danger label={`Delete ${category.title}`} onClick={() => askToDelete(category)} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    );
  }

  return (
    <>
      <PageHeader title="Categories" description="The groups customers browse in the shop.">
        {categories?.length > 0 && addButton}
      </PageHeader>
      {content}
      {form && <CategoryForm category={form.category} onClose={() => setForm(null)} onSaved={handleSaved} />}
      {toDelete && (
        <DeleteDialog title={`Delete ${toDelete.title}?`} busy={isDeleting} error={deleteError} onClose={() => setToDelete(null)} onDelete={handleDelete}>
          The category disappears from the shop. This can't be undone.
        </DeleteDialog>
      )}
    </>
  );
}
