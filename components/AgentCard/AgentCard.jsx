'use client';

import styles from './AgentCard.module.scss';

const SOURCE_LABELS = {
  leboncoin: { logo: '/logos/leboncoin.svg', label: 'Leboncoin' },
  vinted:    { logo: '/logos/vinted.svg',    label: 'Vinted' },
  dealabs:   { logo: '/logos/dealabs.svg',   label: 'Dealabs' },
  ebay_com:  { logo: '/logos/ebay_com.svg',  label: 'eBay.com' },
  ebay_fr:   { logo: '/logos/ebay_fr.svg',   label: 'eBay.fr' },
  amazon:    { logo: '/logos/amazon.svg',    label: 'Amazon' },
};

export default function AgentCard({ agent, onToggle, onEdit, onDelete }) {
  const isActive = agent.active === 1;
  const source = SOURCE_LABELS[agent.source] || SOURCE_LABELS.leboncoin;

  const priceLabel =
    agent.price_min > 0 || agent.price_max < 999999
      ? `${agent.price_min}€ – ${agent.price_max === 999999 ? '∞' : agent.price_max + '€'}`
      : null;

  return (
    <div className={`${styles.card} ${isActive ? styles.active : ''}`}>
      <div className={styles.left}>
        <div className={styles.header}>
          <span className={styles.name}>{agent.name}</span>
          <span className={styles.keyword}>"{agent.keyword}"</span>
        </div>
        <div className={styles.meta}>
          <span className={styles.tag}>
            <img src={source.logo} alt={source.label} className={styles.sourceLogo} />
            {source.label}
          </span>
          {priceLabel && <span className={styles.priceTag}>{priceLabel}</span>}
          {agent.location && <span className={styles.tag}>📍 {agent.location}</span>}
          <span className={styles.tag}>⏱ {agent.interval_min} min</span>
        </div>
      </div>

      <div className={styles.right}>
        {/* iOS toggle switch */}
        <button
          type="button"
          className={`${styles.toggleTrack} ${isActive ? styles.trackOn : ''}`}
          onClick={() => onToggle(agent)}
          title={isActive ? 'Désactiver' : 'Activer'}
          aria-pressed={isActive}
        >
          <span className={`${styles.toggleThumb} ${isActive ? styles.thumbOn : ''}`} />
        </button>

        <button className={styles.editBtn} onClick={() => onEdit(agent)} title="Modifier">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
        </button>
        <button className={styles.deleteBtn} onClick={() => onDelete(agent)} title="Supprimer">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6M14 11v6"/>
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
          </svg>
        </button>
      </div>
    </div>
  );
}
