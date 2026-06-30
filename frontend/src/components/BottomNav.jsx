const TABS = [
  { id: 'dashboard',     label: 'Inicio',    icon: '🏠' },
  { id: 'learn',         label: 'Aprender',  icon: '📖' },
  { id: 'conversations', label: 'Practicar', icon: '💬' },
  { id: 'progress',      label: 'Progreso',  icon: '📊' },
  { id: 'profile',       label: 'Perfil',    icon: '👤' },
];

export default function BottomNav({ active, onNavigate }) {
  return (
    <nav className="bottom-nav">
      {TABS.map(tab => (
        <button
          key={tab.id}
          className={active === tab.id ? 'active' : ''}
          onClick={() => onNavigate(tab.id)}
        >
          <span className="nav-icon">{tab.icon}</span>
          <span>{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}
