import { Router } from 'express';
import organizacoesController from '../controllers/organizacoes.controller.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { 
    validateId, 
    validateOrganizacaoCriar, 
    validateOrganizacaoAtualizar 
} from '../middlewares/validators.js';

const router = Router();

// Rotas públicas
router.get('/', organizacoesController.listar.bind(organizacoesController));
router.get('/:id', validateId, organizacoesController.buscarPorId.bind(organizacoesController));

// Rotas protegidas (requerem autenticação, verificada antes da validação)
router.post('/', authMiddleware, validateOrganizacaoCriar, organizacoesController.criar.bind(organizacoesController));
router.put('/:id', authMiddleware, validateId, validateOrganizacaoAtualizar, organizacoesController.atualizar.bind(organizacoesController));
router.delete('/:id', authMiddleware, validateId, organizacoesController.excluir.bind(organizacoesController));

export default router;