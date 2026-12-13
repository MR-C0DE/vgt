import React from "react";
import styles from "./stylesheets/UsefulLinks.module.css";
import { useLanguage } from "./contexts/LanguageContext";
import { useTranslation } from "react-i18next";

export default function UsefulLinks() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const locale = language === "fr" ? "fr" : "en";
  const tabernacle = `https://branhamtabernacle.org/${locale}`;
  const tapeKids = `https://tapekids.org/${locale}`;
  const links = [
    { label: "Branham Tabernacle", href: `${tabernacle}/home`, logo: "BT.png" },
    { label: "Voice of God Recordings", href: `https://branham.org/${locale}/home`, logo: "VGR-WHEAT.png" },
    { label: "Tape Kids", href: `${tapeKids}/home`, logo: "tape-kids.png" },
    { label: locale === "fr" ? "Le Message" : "The Message", href: `https://themessage.com/${locale}/home`, logo: "themessage.png" },
    { label: "Tape Kids – Creations", href: `${tapeKids}/creations`, logo: "tape-kids-creations.svg" },
    { label: locale === "fr" ? "Branham Tabernacle – En direct" : "Branham Tabernacle – Streaming", href: `${tabernacle}/streaming`, logo: "BT.png" },
    { label: t("letter_archive"), href: `${tabernacle}/archive`, logo: "BT.png" },
  ];

  return (
    <div className={styles.UsefulLinks}>
      <ul className={styles.LinkList}>
        {links.map(({ label, href, logo }) => (
          <li key={href} className={styles.LinkItem}>
            <a className={styles.Link} href={href} target="_blank" rel="noopener noreferrer">
              <img src={`/logos/${logo}`} alt="" className={styles.LinkImage} />
              <p className={styles.LinkText}>{label}</p>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
