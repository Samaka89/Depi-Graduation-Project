import { Router } from "express";
import { Bin, Driver, Factory } from "../../models/Operations.js";
import {
  listAdminBinRequests,
  updateBinPrices,
  updateBinRequestStatus,
  listActiveDrivers,
  listUsers,
  updateUserStatus,
  deleteUser,
  createCrudController,
} from "../../controllers/admin/operationsController.js";

const router = Router();

function mountCrud(path, Model, label) {
  const ctrl = createCrudController(Model, label);
  router.get(`/${path}`, ctrl.list);
  router.post(`/${path}`, ctrl.create);
  router.patch(`/${path}/:id`, ctrl.update);
  router.delete(`/${path}/:id`, ctrl.remove);
}

router.get("/bin-requests", listAdminBinRequests);
router.put("/bin-prices", updateBinPrices);
router.patch("/bin-requests/:id/status", updateBinRequestStatus);

router.get("/drivers/active", listActiveDrivers);
router.get("/users", listUsers);
router.patch("/users/:id/status", updateUserStatus);
router.delete("/users/:id", deleteUser);

mountCrud("bins", Bin, "bin");
mountCrud("drivers", Driver, "driver");
mountCrud("factories", Factory, "factory");

export default router;
