'use client';

import { useState, useEffect, useCallback } from 'react';
import AgentCard from '@/components/AgentCard/AgentCard';
import AgentForm from '@/components/AgentForm/AgentForm';
import ListingCard from '@/components/ListingCard/ListingCard';
import styles from './page.module.scss';

export default function Dashboard() {
  const [agents, setAgents] = useState([]);
  const [listings, setListings] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingAgent, setEditingAgent] = useState(null);
  const [deletingAgent, setDeletingAgent] = useState(null);

  const fetchAgents = useCallback(async () => {
    const res = await fetch('/api/agents');
    if (res.ok) setAgents(await res.json());
  }, []);

  const fetchListings = useCallback(async () => {
    const res = await fetch('/api/listings?limit=30');
    if (res.ok) setListings(await res.json());
  }, []);

  useEffect(() => {
    fetchAgents();
    fetchListings();
    const interval = setInterval(fetchListings, 30000);
    return () => clearInterval(interval);
  }, [fetchAgents, fetchListings]);

  async function handleToggle(agent) {
    const res = await fetch(`/api/agents/${agent.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: agent.active === 1 ? 0 : 1 }),
    });
    if (res.ok) {
      const updated = await res.json();
      setAgents(prev => prev.map(a => (a.id === updated.id ? updated : a)));
    }
  }

  function handleEdit(agent) {
    setEditingAgent(agent);
    setShowForm(true);
  }

  async function handleConfirmDelete() {
    if (!deletingAgent) return;
    const res = await fetch(`/api/agents/${deletingAgent.id}`, { method: 'DELETE' });
    if (res.ok) {
      setAgents(prev => prev.filter(a => a.id !== deletingAgent.id));
      setListings(prev => prev.filter(l => l.agent_id !== deletingAgent.id));
    }
    setDeletingAgent(null);
  }

  function handleSaved(savedAgent) {
    setAgents(prev => {
      const exists = prev.find(a => a.id === savedAgent.id);
      return exists
        ? prev.map(a => (a.id === savedAgent.id ? savedAgent : a))
        : [savedAgent, ...prev];
    });
    fetchListings();
  }

  function handleCloseForm() {
    setShowForm(false);
    setEditingAgent(null);
  }

  const activeCount = agents.filter(a => a.active === 1).length;

  return (
    <main className={styles.page}>
      {/* Header sticky glass */}
      <header className={styles.header}>
        <div className={styles.logo}>
          <span className={styles.logoIcon}>🔍</span>
          <div className={styles.logoText}>
            <span className={styles.logoTitle}>BotScalp</span>
            <span className={styles.logoSub}>Surveillance leboncoin</span>
          </div>
        </div>
        <button
          className={styles.newAgentBtn}
          onClick={() => { setEditingAgent(null); setShowForm(true); }}
        >
          + Nouvel agent
        </button>
      </header>

      {/* Stats row */}
      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <span className={`${styles.statValue} ${styles.statValueActive}`}>{activeCount}</span>
          <span className={styles.statLabel}>Actifs</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>{agents.length}</span>
          <span className={styles.statLabel}>Agents</span>
        </div>
        <div className={styles.statCard}>
          <span className={`${styles.statValue} ${styles.statValueAlert}`}>{listings.length}</span>
          <span className={styles.statLabel}>Alertes</span>
        </div>
      </div>

      {/* Contenu principal */}
      <div className={styles.grid}>
        {/* Colonne gauche : agents */}
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Agents de recherche</h2>
            <span className={styles.badge}>{activeCount}/{agents.length} actifs</span>
          </div>

          <div className={styles.agentList}>
            {agents.length === 0 ? (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon}>🤖</span>
                <span className={styles.emptyText}>
                  Aucun agent configuré.<br />Crée ton premier agent de surveillance.
                </span>
              </div>
            ) : (
              agents.map(agent => (
                <AgentCard
                  key={agent.id}
                  agent={agent}
                  onToggle={handleToggle}
                  onEdit={handleEdit}
                  onDelete={setDeletingAgent}
                />
              ))
            )}
          </div>
        </section>

        {/* Colonne droite : alertes récentes */}
        <aside className={styles.sidePanel}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Alertes récentes</h2>
            <button className={styles.refreshBtn} onClick={fetchListings}>↻ Refresh</button>
          </div>

          <div className={styles.listingList}>
            {listings.length === 0 ? (
              <div className={styles.emptyState}>
                <span className={styles.emptyIcon}>🔔</span>
                <span className={styles.emptyText}>
                  Aucune alerte pour l'instant.<br />Lance le worker pour démarrer les scans.
                </span>
              </div>
            ) : (
              listings.map(listing => (
                <ListingCard key={`${listing.agent_id}-${listing.listing_id}`} listing={listing} />
              ))
            )}
          </div>
        </aside>
      </div>

      {/* Modal formulaire */}
      {showForm && (
        <AgentForm
          agent={editingAgent}
          onClose={handleCloseForm}
          onSaved={handleSaved}
        />
      )}

      {/* Confirmation suppression */}
      {deletingAgent && (
        <div className={styles.deleteConfirm}>
          <p className={styles.deleteText}>
            Supprimer l'agent <strong>"{deletingAgent.name}"</strong> et toutes ses alertes ?
          </p>
          <div className={styles.deleteActions}>
            <button className={styles.cancelDeleteBtn} onClick={() => setDeletingAgent(null)}>
              Annuler
            </button>
            <button className={styles.confirmBtn} onClick={handleConfirmDelete}>
              Supprimer
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
