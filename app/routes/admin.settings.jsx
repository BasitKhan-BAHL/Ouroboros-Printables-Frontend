import { useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { getSettings, updateSettings } from "../catalog";
import { CARD, CheckboxField, ListSkeleton, LoadError, PageHeader, PRIMARY, SECONDARY, SelectField, TextField } from "../components/admin/ui";
import { FormError } from "../components/form";
import { useSettings } from "../context/settings";

export const meta = () => [{ title: "Settings - Admin" }];

const CURRENCIES = [
  { symbol: "€", name: "Euro" },
  { symbol: "$", name: "US dollar" },
  { symbol: "£", name: "British pound" },
  { symbol: "Rs", name: "Pakistani rupee" },
  { symbol: "₹", name: "Indian rupee" },
  { symbol: "¥", name: "Japanese yen" },
];

// What the shop shows until these are saved for the first time.
const DEFAULT_BANNER = {
  showDesktop: true,
  showMobile: true,
  text: "Special Event",
  description: "Enjoy 50% off all amazing printables until the end of the month!",
  buttonText: "Shop Now",
  buttonLink: "/shop",
};
const DEFAULT_DELIVERY = { email: true, directDownload: true };

/** The settings this page edits, out of everything the server has. */
const editable = (settings) => ({
  currency: settings.currency || "€",
  banner: settings.banner || DEFAULT_BANNER,
  delivery_methods: settings.delivery_methods || DEFAULT_DELIVERY,
});

function Section({ title, description, children }) {
  return (
    <section className="grid gap-x-8 gap-y-4 p-5 sm:p-6 lg:grid-cols-3">
      <div className="font-secondary text-detail text-primary-600">
        <h2 className="font-primary text-title-item text-primary-900">{title}</h2>
        <p className="mt-text max-w-prose">{description}</p>
      </div>
      <div className="space-y-4 lg:col-span-2">{children}</div>
    </section>
  );
}

function BannerPreview({ banner }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-lg bg-primary-900 px-4 py-3 text-center font-secondary text-detail text-white">
      <p className="min-w-0 wrap-anywhere">
        <strong className="font-semibold text-secondary-100">{banner.text}</strong> <span>{banner.description}</span>
      </p>
      {banner.buttonText && <span className="rounded-full bg-secondary-500 px-3 py-1 font-semibold">{banner.buttonText}</span>}
    </div>
  );
}

function SettingsForm({ initial, onSaved }) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const { banner, delivery_methods: delivery } = draft;
  const hasChanges = JSON.stringify(draft) !== JSON.stringify(saved);

  const setBanner = (change) => setDraft((prev) => ({ ...prev, banner: { ...prev.banner, ...change } }));
  const setDelivery = (change) => setDraft((prev) => ({ ...prev, delivery_methods: { ...prev.delivery_methods, ...change } }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!delivery.email && !delivery.directDownload) {
      setError("Turn on at least one delivery method, so customers can get what they bought.");
      return;
    }
    setError("");
    setIsSaving(true);
    try {
      await updateSettings(draft);
      setSaved(draft);
      onSaved(draft);
    } catch (err) {
      console.error(err);
      setError("The settings couldn't be saved. Please try again.");
    }
    setIsSaving(false);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className={`${CARD} divide-y divide-primary-200`}>
        <Section title="Currency" description="Prices are shown and charged in this currency. The numbers stay the same, so check your prices after changing it.">
          <SelectField label="Shop currency" value={draft.currency} onChange={(e) => setDraft((prev) => ({ ...prev, currency: e.target.value }))}>
            {CURRENCIES.map(({ symbol, name }) => <option key={symbol} value={symbol}>{name} ({symbol})</option>)}
          </SelectField>
        </Section>

        <Section title="Banner" description="The announcement at the top of every page of the shop.">
          <div className="flex flex-wrap gap-x-8 gap-y-1">
            <CheckboxField label="Show on computers" checked={!!banner.showDesktop} onChange={(e) => setBanner({ showDesktop: e.target.checked })} />
            <CheckboxField label="Show on phones" checked={!!banner.showMobile} onChange={(e) => setBanner({ showMobile: e.target.checked })} />
          </div>
          <TextField label="Title" value={banner.text || ""} onChange={(e) => setBanner({ text: e.target.value })} />
          <TextField label="Message" rows={2} value={banner.description || ""} onChange={(e) => setBanner({ description: e.target.value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Button text" value={banner.buttonText || ""} onChange={(e) => setBanner({ buttonText: e.target.value })} />
            <TextField label="Button link" placeholder="/shop" value={banner.buttonLink || ""} onChange={(e) => setBanner({ buttonLink: e.target.value })} />
          </div>
          <div>
            <p className="mb-text font-secondary text-detail font-medium text-primary-900">Preview</p>
            <BannerPreview banner={banner} />
          </div>
        </Section>

        <Section title="Delivery" description="How customers get their files after paying. At least one has to be on.">
          <CheckboxField
            label="Download on the website"
            hint="Buyers get a download button on the product page and in their order history."
            checked={!!delivery.directDownload}
            onChange={(e) => setDelivery({ directDownload: e.target.checked })}
          />
          <CheckboxField
            label="Email"
            hint="Buyers get their files by email after paying."
            checked={!!delivery.email}
            onChange={(e) => setDelivery({ email: e.target.checked })}
          />
        </Section>
      </div>

      <div className="sticky bottom-4 mt-6 space-y-3 rounded-xl border border-primary-200 bg-white px-5 py-3 shadow-lg">
        <FormError>{error}</FormError>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-secondary text-detail text-primary-600">{hasChanges ? "You have unsaved changes." : "Everything is saved."}</p>
          <div className="flex gap-3">
            {hasChanges && (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => {
                  setDraft(saved);
                  setError("");
                }}
                className={SECONDARY}
              >
                Discard
              </button>
            )}
            <button type="submit" disabled={!hasChanges || isSaving} className={PRIMARY}>{isSaving ? "Saving…" : "Save changes"}</button>
          </div>
        </div>
      </div>
    </form>
  );
}

export default function AdminSettings() {
  const { notify } = useOutletContext();
  const { updateLocalSettings } = useSettings();
  const [settings, setSettings] = useState(null);
  const [hasFailed, setHasFailed] = useState(false);

  // Always what the server has now. Starting from anything else, such as the
  // defaults, would overwrite the saved settings on the next save.
  const loadSettings = async () => {
    setHasFailed(false);
    try {
      setSettings(editable(await getSettings({ fresh: true })));
    } catch (err) {
      console.error(err);
      setHasFailed(true);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  let content = <ListSkeleton rows={3} />;
  if (hasFailed) {
    content = <LoadError onRetry={loadSettings}>The settings couldn't be loaded.</LoadError>;
  } else if (settings) {
    content = (
      <SettingsForm
        initial={settings}
        onSaved={(saved) => {
          updateLocalSettings(saved);
          notify("Settings saved");
        }}
      />
    );
  }

  return (
    <>
      <PageHeader title="Settings" description="Currency, the shop's banner and how files are delivered." />
      {content}
    </>
  );
}
