import { Router, type IRouter } from "express";
import healthRouter from "./health";
import candidatesRouter from "./candidates";
import interviewsRouter from "./interviews";
import activitiesRouter from "./activities";
import dashboardRouter from "./dashboard";
import storageRouter from "./storage";
import sessionsRouter from "./sessions";

const router: IRouter = Router();

router.use(healthRouter);
router.use(candidatesRouter);
router.use(interviewsRouter);
router.use(activitiesRouter);
router.use(dashboardRouter);
router.use(storageRouter);
router.use(sessionsRouter);

export default router;
