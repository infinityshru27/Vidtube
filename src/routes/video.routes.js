import { Router } from "express";
import {
  deleteVideo,
  getChannelVideos,
  getMyVideos,
  getVideo,
  getVideos,
  recordVideoView,
  searchVideos,
  updateVideo,
  uploadVideo,
} from "../controllers/video.controllers.js";
import {
  optionalVerifyJWT,
  verifyJWT,
} from "../middlewares/auth.middlewares.js";
import { upload } from "../middlewares/multer.middlewares.js";

const router = Router();

router.get("/search", searchVideos);
router.get("/mine", verifyJWT, getMyVideos);
router.get("/channel/:username", getChannelVideos);
router.get("/", getVideos);
router.post(
  "/",
  verifyJWT,
  upload.fields([
    { name: "videoFile", maxCount: 1 },
    { name: "thumbnail", maxCount: 1 },
  ]),
  uploadVideo
);
router.post("/:videoId/views", optionalVerifyJWT, recordVideoView);
router.get("/:videoId", getVideo);
router.patch("/:videoId", verifyJWT, updateVideo);
router.delete("/:videoId", verifyJWT, deleteVideo);

export default router;
