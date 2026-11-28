import { Router } from "express";
import * as ctrl from "../controllers/categorias.controller.js";
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { 
    validateId, 
    validateCategoriaCriar, 
    validateCategoriaAtualizar 
} from '../middlewares/validators.js';

const r = Router();

// Rotas públicas
r.get("/", ctrl.list);
r.get("/:id", validateId, ctrl.get);

// Rotas protegidas (requerem autenticação, verificada antes da validação)
r.post("/", authMiddleware, validateCategoriaCriar, ctrl.create);
r.put("/:id", authMiddleware, validateId, validateCategoriaAtualizar, ctrl.update);
r.delete("/:id", authMiddleware, validateId, ctrl.remove);

export default r; 