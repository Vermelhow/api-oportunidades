# Estrutura do Projeto Frontend

## 📁 Organização de Pastas

```
frontend/src/
├── assets/              # Recursos estáticos (imagens, ícones)
├── components/          # Componentes reutilizáveis
│   └── index.js        # Barrel export para imports simplificados
├── context/            # Contextos React (AuthContext, NotificationContext)
├── hooks/              # Custom hooks reutilizáveis
├── pages/              # Páginas/Rotas da aplicação
├── routes/             # Configuração e proteção de rotas
├── services/           # Serviços de comunicação com API
├── styles/             # Arquivos CSS organizados por componente
├── utils/              # Funções utilitárias
├── App.jsx            # Componente raiz
└── main.jsx           # Ponto de entrada da aplicação
```

## 🎨 Componentes

### Componentes de UI Reutilizáveis
- **Header**: Cabeçalho com navegação e autenticação
- **Footer**: Rodapé da aplicação
- **Layout**: Wrapper com Header e Footer
- **OpportunityCard**: Card para exibir oportunidades
- **Sidebar**: Menu lateral para área administrativa
- **AccessibilityButton**: Botão flutuante da central de acessibilidade, fixo no canto inferior direito de todas as telas, com o símbolo de acessibilidade da ONU (`AccessibilityIcon`, com créditos e licença no próprio arquivo e no rodapé do painel). Fica abaixo de menus, janelas e avisos, e o fim da página reserva espaço para ele
- **AccessibilityPanel**: Painel único (gaveta lateral) organizado em quatro categorias (abas com ícone + texto): Visão, Mobilidade, Leitura e compreensão e Todos os recursos (padrão, sem exigir que o usuário informe condição alguma). Os botões ficam em 2 × 2 quando há espaço e em uma coluna quando não há (celulares estreitos ou texto ampliado). Reúne os ajustes (tamanho do texto, alto contraste, espaçamento, orientação sobre leitura em voz alta) e a lista dos recursos que já funcionam sempre, como navegação por teclado e foco visível. Quais recursos aparecem em cada categoria, e o ícone de cada uma (`CategoryIcon`, SVG próprio), é definido em `src/accessibility/resources.js`
- **ReadAloud**: Leitura em voz alta de uma oportunidade (REQ-A33), na página de detalhes: iniciar, pausar, continuar e parar, com estado visual e aviso quando o navegador não oferece síntese de voz

### Componentes de Feedback
- **Loading**: Indicadores de carregamento
- **ErrorBoundary**: Tratamento de erros React
- **Toast**: Notificações temporárias
- **ConfirmModal**: Modal de confirmação

### Componentes de Formulário
- **FormField**: Campo de formulário padronizado
- **SearchBar**: Barra de pesquisa
- **FilterBar**: Barra de filtros

## 🔗 Rotas

### Públicas
- `/` - Home
- `/login` - Login
- `/oportunidades` - Lista de oportunidades
- `/oportunidades/:id` - Detalhes da oportunidade

### Protegidas (requer autenticação)
- `/perfil` - Perfil do usuário
- `/dashboard` - Dashboard administrativo
- `/admin/oportunidades` - Gerenciar oportunidades
- `/admin/organizacoes` - Gerenciar organizações

## 🔧 Utilitários

### Auth (`utils/auth.js`)
- `decodeToken()`: Decodifica token JWT
- `isTokenExpired()`: Verifica expiração do token
- Validações de autenticação

### Custom Hooks
- **useAccessibility**: Acessa as preferências de acessibilidade e o painel (`AccessibilityContext`)
- **useSpeechReader**: Estado e controles do leitor em voz alta (REQ-A33); o leitor é único na aplicação (`useSyncExternalStore`)
- **useAsync**: Gerencia requisições assíncronas
- **useDeleteOportunidade**: Hook especializado para exclusão
- **useOportunidadesFilter**: Gerencia filtros de oportunidades

## 📦 Serviços API

Centraliza todas as chamadas à API REST:
- Autenticação
- Oportunidades (CRUD)
- Organizações (CRUD)
- Categorias
- Interesses

## 🎯 Padrões de Nomenclatura

### Componentes
- **Arquivos**: PascalCase (ex: `Header.jsx`)
- **Exports**: Default export para componente principal
- **CSS**: Mesmo nome do componente (ex: `Header.css`)

### Hooks
- **Prefixo**: Sempre começar com `use`
- **Formato**: camelCase (ex: `useAsync.js`)

### Utilitários
- **Formato**: camelCase (ex: `auth.js`)
- **Funções**: camelCase (ex: `isTokenExpired`)

## 📝 Sistema de Imports

### Barrel Exports
Use o `index.js` para imports simplificados:

```javascript
// ✅ Recomendado
import { Header, Footer, Layout } from './components';

// ❌ Evitar
import Header from './components/Header';
import Footer from './components/Footer';
import Layout from './components/Layout';
```

### Ordem de Imports
1. Dependências externas (React, bibliotecas)
2. Componentes internos
3. Hooks e utilitários
4. Estilos

```javascript
// 1. Externos
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

// 2. Componentes
import { Header, Footer } from './components';

// 3. Hooks/Utils
import { useAuth } from './context/AuthContext';

// 4. Estilos
import './styles/Home.css';
```

## 🧪 Scripts Disponíveis

```bash
npm run dev      # Inicia servidor de desenvolvimento
npm run build    # Build para produção
npm run lint     # Verifica código com ESLint
npm test         # Testes unitários (node:test): preferências de acessibilidade (A29–A32) e leitura em voz alta (A33)
npm run preview  # Preview do build de produção
npm run clean    # Remove arquivos temporários do macOS
```

## 🔐 Contextos

### AuthContext
Gerencia autenticação do usuário:
- Estado do usuário
- Login/Logout
- Validação de token
- Proteção de rotas

### NotificationContext
Gerencia notificações globais:
- Exibir mensagens de sucesso/erro
- Toast notifications
- Feedback de ações

### AccessibilityContext
Gerencia as preferências de acessibilidade (REQ-A29 a REQ-A32), fora do `AuthProvider`:
- Tamanho do texto (100%, 125%, 150%), alto contraste escuro e espaçamento de linhas, letras, palavras e parágrafos
- Estado do painel de acessibilidade (abrir/fechar, retorno do foco ao botão flutuante)
- Persistência em `localStorage` (`@api-oportunidades:a11y-preferences`) e sincronização entre abas
- A lógica de validação, leitura/gravação e aplicação fica em `src/accessibility/preferences.js` (sem React) e é aplicada em `main.jsx` antes do primeiro render
- As preferências viram atributos `data-a11y-*` no `<html>`; os estilos correspondentes estão em `styles/accessibility-preferences.css` (importado por último). Sem preferência salva nenhum atributo existe e a plataforma renderiza como antes

### Leitura em voz alta (REQ-A33)
Não usa contexto nem preferência salva: é uma ação do usuário, sem estado persistente.
- Usa a Web Speech API do navegador (`speechSynthesis`), sem serviços externos, sem custo e sem alterar o backend
- `src/accessibility/speech.js` (sem React): leitor único (`speechReader`), com trechos de até 180 caracteres (o Chromium corta falas longas), escolha de voz pt-BR, pausa/continuação, cancelamento seguro (eventos de falas canceladas são descartados) e aviso quando o motor de voz não responde
- `src/accessibility/opportunityReading.js` (sem React): monta o roteiro a partir de uma lista fixa de campos públicos da oportunidade (título, situação, tipo, categoria, organização, localização, formato, vagas, período, remuneração, descrição, requisitos e benefícios). Ids, link de inscrição e dados do usuário nunca são lidos; URLs viram "link" e emojis são removidos
- `components/ReadAloud.jsx` fica abaixo do cabeçalho da página de detalhes; `<ReadAloud key={id}>` interrompe a leitura ao trocar de oportunidade ou sair da página
- Nunca inicia sozinha. O painel de acessibilidade apenas orienta e informa se o navegador oferece o recurso, sem repetir os botões

## 🎨 Estilos

### Estrutura
- **index.css**: Estilos globais e variáveis CSS
- **[Component].css**: Estilos específicos de cada componente
- **BEM ou padrão similar**: Para nomenclatura de classes

### Variáveis CSS
Utiliza custom properties para cores, espaçamentos e breakpoints:
```css
:root {
  --primary-color: #007bff;
  --secondary-color: #6c757d;
  --success-color: #28a745;
  /* ... */
}
```

## 📊 Fluxo de Dados

```
User Action
    ↓
Component/Page
    ↓
Custom Hook (se necessário)
    ↓
Service (API call)
    ↓
Context (se estado global)
    ↓
Component Update
```

## 🚀 Boas Práticas

1. **Componentização**: Mantenha componentes pequenos e reutilizáveis
2. **Single Responsibility**: Cada componente com uma responsabilidade
3. **Composition over Inheritance**: Use composição de componentes
4. **Hooks personalizados**: Extraia lógica reutilizável
5. **Tratamento de erros**: Sempre trate erros de forma apropriada
6. **Loading states**: Forneça feedback visual durante carregamentos
7. **Acessibilidade**: Use atributos ARIA e navegação por teclado

## 📚 Recursos

- [React Documentation](https://react.dev)
- [React Router](https://reactrouter.com)
- [Vite](https://vitejs.dev)

---

**Última atualização**: 11/06/2026
