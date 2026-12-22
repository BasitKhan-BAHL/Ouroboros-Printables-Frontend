import { useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { getLicenses, createLicense, updateLicense, deleteLicense, formatPrice } from "../catalog";
import Icon from "../components/admin/Icon";
import {
  CARD, DeleteDialog, EmptyState, FormDialog, IconButton, ListSkeleton, LoadError, PageHeader, PRIMARY, SelectField, TextField,
} from "../components/admin/ui";
import { useSettings } from "../context/settings";
import { PERIOD_NAMES, periodName } from "../utils/licenseRules";

export const meta = () => [{ title: "Licenses – Admin" }];

// The licenses customers can buy. The server refuses to sell any other id.
const LICENSE_TYPES = { commercial: "Commercial", enterprise: "Extended commercial" };

function LicenseForm({ license, freeTypes, currency, onClose, onSaved }) {
  const [type, setType] = useState(license?._id || freeTypes[0]);
  const [title, setTitle] = useState(license?.title || "");
  const [description, setDescription] = useState(license?.description || "");
  const [price, setPrice] = useState(license?.price ?? "");
  const [period, setPeriod] = useState(license ? periodName(license) : PERIOD_NAMES[0]);
  const [features, setFeatures] = useState(license?.features.join("\n") || "");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSaving(true);
    const fields = {
      title,
      description,
      price: parseFloat(price),
      period,
      features: features.split("\n").map((line) => line.trim()).filter(Boolean),
    };
    try {
      onSaved(license ? await updateLicense(license._id, fields) : await createLicense({ id: type, ...fields }));
    } catch (err) {
      setError(err.message || "The license couldn't be saved. Please try again.");
      setIsSaving(false);
    }
  };

  return (
    <FormDialog
      title={license ? "Edit license" : "Add license"}
      submitLabel={license ? "Save changes" : "Add license"}
      busy={isSaving}
      error={error}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <div className="space-y-4">
        {!license && (
          <SelectField label="Type" value={type} onChange={(e) => setType(e.target.value)}>
            {freeTypes.map((id) => <option key={id} value={id}>{LICENSE_TYPES[id]}</option>)}
          </SelectField>
        )}
        <TextField label="Name" required value={title} onChange={(e) => setTitle(e.target.value)} />
        <TextField label="Description" required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className="grid grid-cols-2 gap-4">
          <TextField label={`Price (${currency})`} type="number" inputMode="decimal" step="0.01" min="0.01" required value={price} onChange={(e) => setPrice(e.target.value)} />
          <SelectField label="Period" value={period} onChange={(e) => setPeriod(e.target.value)}>
            {PERIOD_NAMES.map((name) => <option key={name}>{name}</option>)}
          </SelectField>
        </div>
        <p className="font-secondary text-label font-normal text-primary-600">
          The period is how long the license lasts after payment. Licenses already sold keep their end date.
        </p>
        <TextField label="What's included" hint="One point per line." required rows={5} value={features} onChange={(e) => setFeatures(e.target.value)} />
      </div>
    </FormDialog>
  );
}

function LicenseCard({ license, currency, onEdit, onDelete }) {
  return (
    <article className={`${CARD} flex flex-col p-5 font-secondary text-detail`}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="pt-1.5 font-primary text-title-item text-primary-900 wrap-anywhere">{license.title}</h2>
        <div className="-mr-2 flex shrink-0">
          <IconButton icon="edit" label={`Edit ${license.title}`} onClick={onEdit} />
          <IconButton icon="trash" danger label={`Delete ${license.title}`} onClick={onDelete} />
        </div>
      </div>
      <p className="mt-1 text-primary-900">
        <span className="font-primary text-title-card tabular-nums">{formatPrice(license.price, currency)}</span>
        <span className="ml-2 text-primary-600">for {periodName(license)}</span>
      </p>
      <p className="mt-3 whitespace-pre-line text-primary-600">{license.description}</p>
      {license.features.length > 0 && (
        <ul className="mt-4 space-y-1.5 border-t border-primary-200 pt-4 text-primary-900">
          {license.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2">
              <Icon name="check" size={16} className="mt-0.5 text-green-700" />
              <span className="min-w-0 wrap-anywhere">{feature}</span>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

export default function AdminLicenses() {
  const { notify } = useOutletContext();
  const { currency } = useSettings();
  const [licenses, setLicenses] = useState(null);
  const [hasFailed, setHasFailed] = useState(false);
  // The open form: { license }, without a license to add a new one.
  const [form, setForm] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const loadLicenses = async () => {
    setHasFailed(false);
    try {
      setLicenses(await getLicenses({ fresh: true }));
    } catch (err) {
      console.error(err);
      setHasFailed(true);
    }
  };

  useEffect(() => {
    loadLicenses();
  }, []);

  const freeTypes = Object.keys(LICENSE_TYPES).filter((id) => !licenses?.some((license) => license._id === id));

  // Updates the list from the saved license instead of reloading it.
  const handleSaved = (saved) => {
    setLicenses((prev) =>
      form.license ? prev.map((license) => (license._id === saved._id ? saved : license)) : [...prev, saved]
    );
    notify(form.license ? "License saved" : "License added");
    setForm(null);
  };

  const askToDelete = (license) => {
    setDeleteError("");
    setToDelete(license);
  };

  const handleDelete = async () => {
    setDeleteError("");
    setIsDeleting(true);
    try {
      await deleteLicense(toDelete._id);
      setLicenses((prev) => prev.filter((license) => license !== toDelete));
      setToDelete(null);
      notify("License deleted");
    } catch (err) {
      setDeleteError(err.message || "The license couldn't be deleted. Please try again.");
    }
    setIsDeleting(false);
  };

  const addButton = (
    <button type="button" onClick={() => setForm({})} disabled={freeTypes.length === 0} className={PRIMARY}>
      <Icon name="plus" size={16} />
      Add license
    </button>
  );

  let content;
  if (hasFailed) {
    content = <LoadError onRetry={loadLicenses}>The licenses couldn't be loaded.</LoadError>;
  } else if (!licenses) {
    content = <ListSkeleton rows={2} />;
  } else if (licenses.length === 0) {
    content = (
      <div className={CARD}>
        <EmptyState icon="licenses" title="No licenses yet" action={addButton}>
          Customers need a license before they can buy products, so the shop can't sell anything without one.
        </EmptyState>
      </div>
    );
  } else {
    content = (
      <>
        <div className="grid items-start gap-6 md:grid-cols-2">
          {licenses.map((license) => (
            <LicenseCard
              key={license._id}
              license={license}
              currency={currency}
              onEdit={() => setForm({ license })}
              onDelete={() => askToDelete(license)}
            />
          ))}
        </div>
        {freeTypes.length === 0 && (
          <p className="mt-5 font-secondary text-detail text-primary-600">
            The shop sells two types of license and both are set up. To add a new one, delete one of these first.
          </p>
        )}
      </>
    );
  }

  return (
    <>
      <PageHeader title="Licenses" description="What customers buy before they can order products.">
        {licenses?.length > 0 && addButton}
      </PageHeader>
      {content}
      {form && (
        <LicenseForm license={form.license} freeTypes={freeTypes} currency={currency} onClose={() => setForm(null)} onSaved={handleSaved} />
      )}
      {toDelete && (
        <DeleteDialog title={`Delete ${toDelete.title}?`} busy={isDeleting} error={deleteError} onClose={() => setToDelete(null)} onDelete={handleDelete}>
          Customers can no longer buy it. Licenses already sold stay valid until their end date. This can't be undone.
        </DeleteDialog>
      )}
    </>
  );
}
