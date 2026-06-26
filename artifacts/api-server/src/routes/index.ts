import { Router, type IRouter } from "express";
import healthRouter from "./health";
import receiptsRouter from "./receipts";
import stripeRouter from "./stripe";

const router: IRouter = Router();

router.use(healthRouter);
router.use(receiptsRouter);
router.use(stripeRouter);

export default router;
