'use client';

import Image from 'next/image';
import styles from './ListingCard.module.scss';

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'à l\'instant';
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `il y a ${hours}h`;
  return `il y a ${Math.floor(hours / 24)}j`;
}

export default function ListingCard({ listing }) {
  return (
    <div className={styles.card}>
      {listing.image_url ? (
        <Image
          className={styles.image}
          src={listing.image_url}
          alt={listing.title}
          width={64}
          height={64}
          unoptimized
        />
      ) : (
        <div className={styles.imagePlaceholder}>📦</div>
      )}

      <div className={styles.body}>
        <span className={styles.agentBadge}>{listing.agent_name}</span>
        <span className={styles.title}>{listing.title}</span>
        <div className={styles.meta}>
          <span className={styles.time}>{timeAgo(listing.seen_at)}</span>
        </div>
      </div>

      <div className={styles.right}>
        <span className={styles.price}>{listing.price}€</span>
        <a
          href={listing.url}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.link}
        >
          Voir →
        </a>
      </div>
    </div>
  );
}
