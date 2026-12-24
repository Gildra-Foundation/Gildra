import { NotFoundPage, notFoundMetadata } from "@/components/layout/NotFoundPage";

export const metadata = notFoundMetadata("ru");

export default function NotFound() {
  return <NotFoundPage locale="ru" />;
}
