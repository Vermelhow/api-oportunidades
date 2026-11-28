import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { getOportunidadeById, getInteressesByPessoa, createInteresse } from '../services/api';
import { useNotification } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import { Loading, ErrorMessage, ButtonLoading, ReadAloud } from '../components';
import '../styles/OportunidadeDetalhe.css';

export default function OportunidadeDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { showError, showSuccess } = useNotification();
  const { signed, user } = useAuth();
  const [oportunidade, setOportunidade] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [jaInteressado, setJaInteressado] = useState(false);
  const [enviandoInteresse, setEnviandoInteresse] = useState(false);

  useEffect(() => {
    getOportunidadeById(id)
      .then((response) => {
        setOportunidade(response.data || response);
        setLoading(false);
      })
      .catch((err) => {
        const errorMsg = err.message || 'Erro ao carregar oportunidade';
        setError(err);
        showError(errorMsg);
        setLoading(false);
      });
  }, [id, showError]);

  // Verifica se o usuário logado já demonstrou interesse nesta oportunidade
  useEffect(() => {
    if (!signed || !user?.id) return;

    getInteressesByPessoa(user.id)
      .then((response) => {
        const interesses = response?.data || response || [];
        const existente = interesses.some((i) => String(i.oportunidade_id) === String(id));
        setJaInteressado(existente);
      })
      .catch(() => {
        // Falha silenciosa: não bloqueia a exibição da página
      });
  }, [signed, user?.id, id]);

  async function handleDemonstrarInteresse() {
    if (!signed) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }

    setEnviandoInteresse(true);
    try {
      await createInteresse({ pessoa_id: user.id, oportunidade_id: Number(id) });
      setJaInteressado(true);
      showSuccess('Interesse registrado com sucesso! A organização entrará em contato.');
    } catch (err) {
      showError(err.message || 'Erro ao registrar interesse');
    } finally {
      setEnviandoInteresse(false);
    }
  }

  // Formata datas
  const formatDate = (dateString) => {
    if (!dateString) return null;
    try {
      // AAAA-MM-DD sem horário seria interpretado como UTC e exibido um dia antes no Brasil
      const date = /^\d{4}-\d{2}-\d{2}$/.test(dateString)
        ? new Date(`${dateString}T00:00:00`)
        : new Date(dateString);
      return date.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  // Formata salário
  const formatSalary = (value) => {
    if (!value) return null;
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  // Mapeia ícones para tipos
  const tipoIcons = {
    emprego: '💼',
    estagio: '🎓',
    curso: '📚',
    evento: '🎉',
    projeto: '🚀',
    voluntariado: '❤️'
  };

  // Mapeia ícones para formatos
  const formatoIcons = {
    presencial: '🏢',
    remoto: '💻',
    hibrido: '🔄'
  };

  // Mapeia classes CSS para status
  const statusClasses = {
    ativa: 'status-active',
    encerrada: 'status-closed',
    pausada: 'status-paused'
  };

  // Mapeia textos para status
  const statusTexts = {
    ativa: 'Ativa',
    encerrada: 'Encerrada',
    pausada: 'Pausada'
  };

  if (loading) {
    return (
      <Layout>
        <Loading 
          fullscreen={false} 
          text="Carregando detalhes da oportunidade..." 
          size="lg"
        />
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <ErrorMessage
          title="Erro ao Carregar Oportunidade"
          message={error.message || 'Não foi possível carregar os detalhes desta oportunidade'}
          onRetry={() => window.location.reload()}
          showRetry={true}
        />
        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <button onClick={() => navigate('/oportunidades')} className="btn btn-outline">
            <span aria-hidden="true">←</span> Voltar para Oportunidades
          </button>
        </div>
      </Layout>
    );
  }

  if (!oportunidade) {
    return (
      <Layout>
        <div className="error-container">
          <h2><span aria-hidden="true">🔍</span> Oportunidade não encontrada</h2>
          <p>A oportunidade que você procura não existe ou foi removida.</p>
          <button onClick={() => navigate('/oportunidades')} className="btn btn-primary">
            Voltar para Oportunidades
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="oportunidade-detalhe-page">
        {/* Breadcrumb */}
        <nav className="breadcrumb" aria-label="Trilha de navegação">
          <Link to="/">Home</Link>
          <span className="separator">›</span>
          <Link to="/oportunidades">Oportunidades</Link>
          <span className="separator">›</span>
          <span className="current" aria-current="page">{oportunidade.titulo}</span>
        </nav>

        {/* Header da Oportunidade */}
        <header className="oportunidade-header">
          <div className="header-badges">
            {oportunidade.status && (
              <span className={`badge badge-status ${statusClasses[oportunidade.status] || ''}`}>
                {statusTexts[oportunidade.status] || oportunidade.status}
              </span>
            )}
            {oportunidade.tipo && (
              <span className="badge badge-type">
                <span aria-hidden="true">{tipoIcons[oportunidade.tipo] || '📌'}</span> {oportunidade.tipo}
              </span>
            )}
          </div>

          <h1 className="oportunidade-title">{oportunidade.titulo}</h1>

          {oportunidade.categoria_nome && (
            <div className="oportunidade-category">
              <span className="category-icon" aria-hidden="true">🏷️</span>
              <span className="category-name">{oportunidade.categoria_nome}</span>
            </div>
          )}
        </header>

        {/* REQ-A33: leitura em voz alta, só por ação do usuário. key={id} interrompe a leitura assim que a rota troca de oportunidade */}
        <ReadAloud key={id} oportunidade={oportunidade} />

        {/* Grid de Conteúdo */}
        <div className="content-grid">
          {/* Coluna Principal */}
          <div className="main-content">
            {/* Descrição */}
            <section className="content-section">
              <h2 className="section-title"><span aria-hidden="true">📋</span> Sobre a Oportunidade</h2>
              <p className="description-text">{oportunidade.descricao}</p>
            </section>

            {/* Requisitos */}
            {oportunidade.requisitos && (
              <section className="content-section">
                <h2 className="section-title"><span aria-hidden="true">✅</span> Requisitos</h2>
                <p className="section-text">{oportunidade.requisitos}</p>
              </section>
            )}

            {/* Benefícios */}
            {oportunidade.beneficios && (
              <section className="content-section">
                <h2 className="section-title"><span aria-hidden="true">🎁</span> Benefícios</h2>
                <p className="section-text">{oportunidade.beneficios}</p>
              </section>
            )}

            {/* Salário */}
            {(oportunidade.salario_min || oportunidade.salario_max) && (
              <section className="content-section">
                <h2 className="section-title"><span aria-hidden="true">💰</span> Remuneração</h2>
                <p className="salary-range">
                  {oportunidade.salario_min && formatSalary(oportunidade.salario_min)}
                  {oportunidade.salario_min && oportunidade.salario_max && ' - '}
                  {oportunidade.salario_max && formatSalary(oportunidade.salario_max)}
                </p>
              </section>
            )}
          </div>

          {/* Sidebar */}
          <aside className="oportunidade-sidebar">
            {/* Organização */}
            {oportunidade.organizacao_nome && (
              <div className="info-card">
                <h3 className="info-card-title"><span aria-hidden="true">🏢</span> Organização</h3>
                <p className="info-card-value">{oportunidade.organizacao_nome}</p>
              </div>
            )}

            {/* Informações Principais */}
            <div className="info-card">
              <h3 className="info-card-title"><span aria-hidden="true">📌</span> Informações</h3>
              <div className="info-list">
                {oportunidade.localizacao && (
                  <div className="info-item">
                    <span className="info-icon" aria-hidden="true">📍</span>
                    <div className="info-content">
                      <span className="info-label">Localização</span>
                      <span className="info-value">{oportunidade.localizacao}</span>
                    </div>
                  </div>
                )}

                {oportunidade.formato && (
                  <div className="info-item">
                    <span className="info-icon" aria-hidden="true">{formatoIcons[oportunidade.formato] || '📋'}</span>
                    <div className="info-content">
                      <span className="info-label">Formato</span>
                      <span className="info-value">{oportunidade.formato}</span>
                    </div>
                  </div>
                )}

                {oportunidade.vagas_disponiveis && (
                  <div className="info-item">
                    <span className="info-icon" aria-hidden="true">👥</span>
                    <div className="info-content">
                      <span className="info-label">Vagas</span>
                      <span className="info-value">
                        {oportunidade.vagas_disponiveis} {oportunidade.vagas_disponiveis === 1 ? 'vaga' : 'vagas'}
                      </span>
                    </div>
                  </div>
                )}

                {(oportunidade.data_inicio || oportunidade.data_fim) && (
                  <div className="info-item">
                    <span className="info-icon" aria-hidden="true">📅</span>
                    <div className="info-content">
                      <span className="info-label">Período</span>
                      <span className="info-value">
                        {oportunidade.data_inicio && formatDate(oportunidade.data_inicio)}
                        {oportunidade.data_inicio && oportunidade.data_fim && ' até '}
                        {oportunidade.data_fim && formatDate(oportunidade.data_fim)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Ações */}
            <div className="actions-card">
              <button
                className="btn btn-primary btn-block"
                onClick={handleDemonstrarInteresse}
                disabled={enviandoInteresse || jaInteressado}
              >
                {enviandoInteresse ? (
                  <><ButtonLoading /> Enviando...</>
                ) : jaInteressado ? (
                  <><span aria-hidden="true">✓</span> Interesse já registrado</>
                ) : (
                  oportunidade.link_inscricao ? 'Candidatar-se' : 'Demonstrar Interesse'
                )}
              </button>
              {oportunidade.link_inscricao && (
                <a 
                  href={oportunidade.link_inscricao} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="btn btn-outline btn-block"
                >
                  Acessar Link Externo <span aria-hidden="true">🔗</span>
                </a>
              )}
              <button 
                onClick={() => navigate('/oportunidades')} 
                className="btn btn-secondary btn-block"
              >
                <span aria-hidden="true">←</span> Voltar
              </button>
            </div>
          </aside>
        </div>
      </div>
    </Layout>
  );
}
