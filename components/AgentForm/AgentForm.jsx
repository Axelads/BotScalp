'use client';

import { useState } from 'react';
import styles from './AgentForm.module.scss';

const SOURCES = [
  { value: 'leboncoin', label: 'Leboncoin', logo: '/logos/leboncoin.svg' },
  { value: 'vinted',    label: 'Vinted',    logo: '/logos/vinted.svg' },
  { value: 'dealabs',   label: 'Dealabs',   logo: '/logos/dealabs.svg' },
  { value: 'ebay_com',  label: 'eBay.com',  logo: '/logos/ebay_com.svg' },
  { value: 'ebay_fr',   label: 'eBay.fr',   logo: '/logos/ebay_fr.svg' },
  { value: 'amazon',    label: 'Amazon',    logo: '/logos/amazon.svg' },
];

const DEFAULTS = {
  name: '',
  keyword: '',
  price_min: '',
  price_max: '',
  location: '',
  interval_min: '5',
  source: 'leboncoin',
};

export default function AgentForm({ agent, onClose, onSaved }) {
  const isEdit = !!agent;

  const [form, setForm] = useState(
    agent
      ? {
          name: agent.name,
          keyword: agent.keyword,
          price_min: agent.price_min > 0 ? String(agent.price_min) : '',
          price_max: agent.price_max < 999999 ? String(agent.price_max) : '',
          location: agent.location || '',
          interval_min: String(agent.interval_min || 5),
          source: agent.source || 'leboncoin',
        }
      : DEFAULTS
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function set(key, value) {
    setForm(f => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.name.trim() || !form.keyword.trim()) {
      setError('Le nom et le mot-clé sont obligatoires.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: form.name.trim(),
        keyword: form.keyword.trim(),
        price_min: form.price_min ? parseInt(form.price_min) : 0,
        price_max: form.price_max ? parseInt(form.price_max) : 999999,
        location: form.location.trim(),
        interval_min: parseInt(form.interval_min) || 5,
        source: form.source,
      };

      const url = isEdit ? `/api/agents/${agent.id}` : '/api/agents';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur serveur');

      onSaved(data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        <div className={styles.handle} />

        <div className={styles.header}>
          <h2 className={styles.title}>{isEdit ? 'Modifier l\'agent' : 'Nouvel agent'}</h2>
          <button type="button" className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        {error && <div className={styles.error}>{error}</div>}

        <form className={styles.form} onSubmit={handleSubmit}>

          {/* Segmented control plateforme */}
          <div>
            <p className={styles.segmentedLabel}>Plateforme</p>
            <div className={styles.segmented}>
              {SOURCES.map(s => (
                <button
                  key={s.value}
                  type="button"
                  className={`${styles.segment} ${form.source === s.value ? styles.segmentActive : ''}`}
                  onClick={() => set('source', s.value)}
                >
                  <img src={s.logo} alt={s.label} className={styles.segmentLogo} />
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Infos agent */}
          <div>
            <div className={styles.group}>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Nom de l'agent</span>
                <input
                  className={styles.fieldInput}
                  placeholder="ex: iPhone 15 Pro"
                  value={form.name}
                  onChange={e => set('name', e.target.value)}
                />
              </div>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Mot-clé de recherche</span>
                <input
                  className={styles.fieldInput}
                  placeholder="ex: iphone 15 pro 256go"
                  value={form.keyword}
                  onChange={e => set('keyword', e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Fourchette de prix */}
          <div>
            <p className={styles.groupLabel}>Fourchette de prix</p>
            <div className={styles.fieldRow}>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Prix min (€)</span>
                <input
                  className={styles.fieldInput}
                  type="number"
                  placeholder="0"
                  min={0}
                  value={form.price_min}
                  onChange={e => set('price_min', e.target.value)}
                />
              </div>
              <div className={styles.fieldDivider} />
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Prix max (€)</span>
                <input
                  className={styles.fieldInput}
                  type="number"
                  placeholder="Sans limite"
                  min={0}
                  value={form.price_max}
                  onChange={e => set('price_max', e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Localisation — Leboncoin uniquement */}
          {form.source === 'leboncoin' && (
            <div className={styles.group}>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Ville (optionnel)</span>
                <input
                  className={styles.fieldInput}
                  placeholder="ex: Paris, Lyon, Marseille…"
                  value={form.location}
                  onChange={e => set('location', e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Intervalle */}
          <div>
            <div className={styles.group}>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Intervalle de scan (minutes)</span>
                <input
                  className={styles.fieldInput}
                  type="number"
                  placeholder="5"
                  min={1}
                  max={60}
                  value={form.interval_min}
                  onChange={e => set('interval_min', e.target.value)}
                />
              </div>
            </div>
            <p className={styles.hint}>Minimum recommandé : 5 min pour éviter d'être bloqué.</p>
          </div>

          <div className={styles.footer}>
            <button type="submit" className={styles.submitBtn} disabled={loading}>
              {loading ? 'Enregistrement…' : isEdit ? 'Mettre à jour' : 'Créer l\'agent'}
            </button>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>
              Annuler
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
