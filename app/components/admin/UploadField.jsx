import { useId, useState } from "react";
import { compressImage, dataUrlBytes, formatBytes, IMAGE_TARGET_BYTES } from "../../utils/images";
import Icon from "./Icon";
import { SECONDARY } from "./ui";

const AREA =
  "relative flex items-center justify-center rounded-lg border border-dashed border-primary-300 bg-primary-50 transition-colors hover:border-primary-500 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary-900";

/** The real file input, stretched over the box around it, so dropping a file works too. */
function FileInput({ onFile, className = "", ...props }) {
  return (
    <input
      type="file"
      onChange={(e) => {
        const file = e.target.files[0];
        e.target.value = "";
        if (file) onFile(file);
      }}
      className={`absolute inset-0 h-full w-full cursor-pointer opacity-0 ${className}`}
      {...props}
    />
  );
}

/** "Replace" and "Remove" for a file that's there already. */
function FileActions({ label, onFile, onRemove, ...inputProps }) {
  return (
    <div className="flex gap-2">
      <span className={`${SECONDARY} relative has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary-900`}>
        Replace
        <FileInput onFile={onFile} aria-label={`Replace ${label.toLowerCase()}`} {...inputProps} />
      </span>
      <button type="button" onClick={onRemove} aria-label={`Remove ${label.toLowerCase()}`} className={SECONDARY}>Remove</button>
    </div>
  );
}

function EmptyArea({ icon, prompt, hint, className = "", ...inputProps }) {
  return (
    <div className={`${AREA} ${className}`}>
      <div className="flex flex-col items-center px-4 py-5 text-center">
        <Icon name={icon} size={22} className="text-primary-500" />
        <p className="mt-2 font-medium text-primary-900">{prompt}</p>
        <p className="mt-0.5 text-label font-normal text-primary-600">{hint}</p>
      </div>
      <FileInput {...inputProps} />
    </div>
  );
}

/** An image, made smaller in the browser before it's saved. */
export function ImageField({ label, hint, value, onChange, onError, onBusy }) {
  const labelId = useId();
  const [isBusy, setIsBusy] = useState(false);
  const setBusy = (busy) => {
    setIsBusy(busy);
    onBusy(busy);
  };

  const onFile = async (file) => {
    onError("");
    setBusy(true);
    try {
      onChange(await compressImage(file));
    } catch (err) {
      onError(err.message || "Couldn't read that image.");
    }
    setBusy(false);
  };

  return (
    <div role="group" aria-labelledby={labelId} className="font-secondary text-detail">
      <p id={labelId} className="mb-text font-medium text-primary-900">{label}</p>
      {value ? (
        <>
          <img src={value} alt="" className="aspect-[4/3] w-full rounded-lg border border-primary-200 bg-primary-100 object-cover" />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <FileActions label={label} accept="image/*" onFile={onFile} onRemove={() => onChange("")} />
            {value.startsWith("data:") && (
              <p className="text-label font-normal text-primary-600">
                {formatBytes(dataUrlBytes(value))}
                {dataUrlBytes(value) > IMAGE_TARGET_BYTES && ", made smaller when you save"}
              </p>
            )}
          </div>
        </>
      ) : (
        <EmptyArea
          icon="image"
          className="aspect-[4/3]"
          prompt={isBusy ? "Making the image smaller…" : "Choose or drop an image"}
          hint={hint}
          accept="image/*"
          aria-label={label}
          disabled={isBusy}
          onFile={onFile}
        />
      )}
    </div>
  );
}

/** Any other file. name is that of the chosen or already stored file. */
export function FileField({ label, hint, name, note, onFile, onRemove }) {
  const labelId = useId();
  return (
    <div role="group" aria-labelledby={labelId} className="font-secondary text-detail">
      <p id={labelId} className="mb-text font-medium text-primary-900">{label}</p>
      {name ? (
        <div className="rounded-lg border border-primary-200 bg-primary-50 p-3">
          <div className="mb-3 flex items-start gap-2">
            <Icon name="products" className="mt-px text-primary-600" />
            <div className="min-w-0">
              <p className="font-medium text-primary-900 wrap-anywhere">{name}</p>
              <p className="text-label font-normal text-primary-600">{note}</p>
            </div>
          </div>
          <FileActions label={label} onFile={onFile} onRemove={onRemove} />
        </div>
      ) : (
        <EmptyArea icon="upload" prompt="Choose or drop a file" hint={hint} aria-label={label} onFile={onFile} />
      )}
    </div>
  );
}
