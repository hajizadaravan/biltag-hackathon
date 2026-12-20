import { percent, t } from "./ui-i18n";
import { Icon } from "./workspace";

// The zoom toolbar every map uses: zoom out, level, zoom in, fit.
export function ZoomBar({
  level,
  zoomOut,
  zoomIn,
  fit,
  reset,
  canOut = true,
  canIn = true,
  keys = false,
  fitName,
  className,
}: {
  level: number;
  zoomOut: () => void;
  zoomIn: () => void;
  fit: () => void;
  // When set, the level is a button that returns to 100%.
  reset?: () => void;
  canOut?: boolean;
  canIn?: boolean;
  // The map listens to +, - and 0.
  keys?: boolean;
  fitName?: string;
  className?: string;
}) {
  return (
    <div
      className={"zoom-bar toolbar-float" + (className ? " " + className : "")}
      role="group"
      aria-label={t("Harita yakınlaştırma")}
    >
      <button
        type="button"
        className="icon-button"
        data-tool="minus"
        aria-label={t("Uzaklaştır")}
        title={keys ? t("Uzaklaştır (−)") : t("Uzaklaştır")}
        disabled={!canOut}
        onClick={zoomOut}
      >
        <Icon name="minus" />
      </button>
      {reset ? (
        <button
          type="button"
          className="zoom-value"
          onClick={reset}
          aria-label={t("Yakınlaştırma yüzde {0}. Yüzde 100'e dön", level)}
        >
          {percent(level)}
        </button>
      ) : (
        <output className="zoom-value" aria-live="polite" aria-label={t("Yakınlaştırma")}>
          {percent(level)}
        </output>
      )}
      <button
        type="button"
        className="icon-button"
        data-tool="plus"
        aria-label={t("Yakınlaştır")}
        title={keys ? t("Yakınlaştır (+)") : t("Yakınlaştır")}
        disabled={!canIn}
        onClick={zoomIn}
      >
        <Icon name="plus" />
      </button>
      <button
        type="button"
        className="zoom-fit"
        data-tool="fit"
        aria-label={fitName}
        title={keys ? t("Haritayı sığdır (0)") : undefined}
        onClick={fit}
      >
        <Icon name="scan" />
        {t("Sığdır")}
      </button>
    </div>
  );
}
