import { AtlasInput } from "@gildra/atlas-ui/AtlasField";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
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
  return <form className={styles.lookup} role="search" aria-label={section} action={action} method="get">
    {type && <input type="hidden" name="type" value={type} />}
    {product && <input type="hidden" name="product" value={product} />}
    <AtlasInput className={styles.query} type="search" name="q" maxLength={120} placeholder={placeholder ?? section}
      aria-label={copy.searchFieldLabel} enterKeyHint="search" />
    <AtlasButton type="submit">{copy.searchSubmit}</AtlasButton>
  </form>;
}
