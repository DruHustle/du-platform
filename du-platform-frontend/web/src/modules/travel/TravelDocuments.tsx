import { useTranslation } from "react-i18next";
import { travelDocuments } from "@/domain/travelDocuments";

export default function TravelDocuments() {
  const { t } = useTranslation();
  return (
    <section
      id="before-you-travel"
      className="travel-guides"
      aria-labelledby="before-you-travel-title"
    >
      <h2 id="before-you-travel-title" className="page-section-title">
        {t("travel.documents.title")}
      </h2>
      <p>{t("travel.documents.reviewed")}</p>
      <div className="travel-guides-grid">
        {travelDocuments.map(({ id, source }) => (
          <article key={id} className="content-panel">
            <h3>{t(`travel.documents.${id}.title`)}</h3>
            <p>{t(`travel.documents.${id}.body`)}</p>
            <a href={source} target="_blank" rel="noopener noreferrer">
              {t(`travel.documents.${id}.action`)}
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
