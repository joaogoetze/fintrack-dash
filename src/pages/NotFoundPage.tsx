import { Link } from "react-router-dom";

function NotFoundPage() {
  return (
    <div className="page-container">
      <div className="empty-state">
        <p>Página não encontrada</p>
        <Link className="not-found-link" to="/">Ir para a Visão geral</Link>
      </div>
    </div>
  );
}

export default NotFoundPage;
