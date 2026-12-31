import { AtlasInput } from "@gildra/atlas-ui/AtlasField";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { SearchRouteForm } from "@/components/platform/search/SearchRouteForm";
import { searchCopy } from "@/components/platform/search/searchCopy";
import { libraryCopy } from "@/components/library/libraryCopy";
import type { Lang } from "@/lib/i18n-paths";
import styles from "./entityDetail.module.css";

type Props = {
  lang: Lang;
  action: string;
  section: string;
  placeholder?: string;
  product?: string;
  type?: string;
};

/** Search within the open catalog, including on pages rendered without JS. */
export function RecordSearch({ lang, action, section, placeholder, type, product }: Props) {
  const copy = libraryCopy[lang];
  return <SearchRouteForm className={styles.lookup} role="search" label={section} action={action}
    lengthError={type ? copy.foreverQueryLength : searchCopy[lang].tooLong} maxUnits={type ? 120 : undefined}>
    {type && <input type="hidden" name="type" value={type} />}
    {product && <input type="hidden" name="product" value={product} />}
    <AtlasInput className={styles.query} type="search" name="q" placeholder={placeholder ?? section}
      aria-label={`${section} · ${copy.searchFieldLabel}`} enterKeyHint="search" />
    <AtlasButton type="submit">{copy.searchSubmit}</AtlasButton>
  </SearchRouteForm>;
}
