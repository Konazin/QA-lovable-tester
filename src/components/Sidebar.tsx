import { NavLink } from 'react-router-dom';
import { FaTachometerAlt, FaVial, FaBug, FaPlayCircle, FaThList, FaChartBar, FaCog, FaFlask } from 'react-icons/fa';

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <h2>
          <span></span> Lovable QA
        </h2>
        <small>Testador de Sistemas v1.0</small>
      </div>
      <nav>
        <NavLink to="/" end>
          <FaTachometerAlt /> Dashboard
        </NavLink>
        <NavLink to="/test-cases">
          <FaVial /> Casos de Teste
        </NavLink>
        <NavLink to="/test-runner">
          <FaPlayCircle /> Executar Testes
        </NavLink>
        <NavLink to="/auto-tests">
          <FaFlask /> Testes Automáticos
        </NavLink>
        <NavLink to="/bugs">
          <FaBug /> Bugs
        </NavLink>
        <NavLink to="/templates">
          <FaThList /> Templates
        </NavLink>
        <NavLink to="/reports">
          <FaChartBar /> Relatórios
        </NavLink>
        <NavLink to="/settings">
          <FaCog /> Configurações
        </NavLink>
      </nav>
    </aside>
  );
}
