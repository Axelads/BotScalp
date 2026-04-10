import './globals.scss';

export const metadata = {
  title: 'BotScalp — Surveillez vos recherches',
  description: 'Bot de surveillance des annonces sur plusieurs plateforme avec alertes en temps réel',
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
