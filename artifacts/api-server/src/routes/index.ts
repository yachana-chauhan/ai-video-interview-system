import { Router, type IRouter } from "express";
import healthRouter from "./health";
import candidatesRouter from "./candidates";
import interviewsRouter from "./interviews";
import activitiesRouter from "./activities";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(candidatesRouter);
router.use(interviewsRouter);
router.use(activitiesRouter);
router.use(dashboardRouter);

export default router;
