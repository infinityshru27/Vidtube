import { User } from "../models/user.models.js";
import { Video } from "../models/video.models.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { uploadOnCloudinary, deleteFromCloudinary } from "../utils/cloudinary.js";

const pageOptions = (query) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 12));
  return { page, limit, skip: (page - 1) * limit };
};

const videoDetails = {
  path: "owner",
  select: "fullname username avatar",
};

const getPublishedVideos = async (filter, query) => {
  const { page, limit, skip } = pageOptions(query);
  const [videos, totalVideos] = await Promise.all([
    Video.find({ ...filter, isPublished: true })
      .populate(videoDetails)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Video.countDocuments({ ...filter, isPublished: true }),
  ]);
  return {
    videos,
    page,
    limit,
    totalVideos,
    totalPages: Math.ceil(totalVideos / limit),
  };
};

const getVideos = asyncHandler(async (req, res) => {
  const results = await getPublishedVideos({}, req.query);
  return res.status(200).json(new ApiResponse(200, results, "Videos fetched"));
});

const searchVideos = asyncHandler(async (req, res) => {
  const query = String(req.query.q || "").trim().slice(0, 100);
  if (!query) {
    const results = await getPublishedVideos({}, req.query);
    return res.status(200).json(new ApiResponse(200, results, "Videos fetched"));
  }

  const expression = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const matchingOwners = await User.find({
    $or: [{ username: expression }, { fullname: expression }],
  }).select("_id");
  const results = await getPublishedVideos(
    {
      $or: [
        { title: expression },
        { description: expression },
        { owner: { $in: matchingOwners.map((owner) => owner._id) } },
      ],
    },
    req.query
  );
  return res.status(200).json(new ApiResponse(200, results, "Search results fetched"));
});

const getChannelVideos = asyncHandler(async (req, res) => {
  const owner = await User.findOne({
    username: req.params.username.toLowerCase(),
  }).select("_id");
  if (!owner) throw new ApiError(404, "Channel not found");

  const results = await getPublishedVideos({ owner: owner._id }, req.query);
  return res.status(200).json(new ApiResponse(200, results, "Channel videos fetched"));
});

const getMyVideos = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageOptions(req.query);
  const filter = { owner: req.user._id };
  const [videos, totalVideos] = await Promise.all([
    Video.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Video.countDocuments(filter),
  ]);
  return res.status(200).json(
    new ApiResponse(200, {
      videos,
      page,
      limit,
      totalVideos,
      totalPages: Math.ceil(totalVideos / limit),
    }, "Your videos fetched")
  );
});

const uploadVideo = asyncHandler(async (req, res) => {
  const title = String(req.body.title || "").trim();
  const description = String(req.body.description || "").trim();
  const videoFile = req.files?.videoFile?.[0];
  const thumbnailFile = req.files?.thumbnail?.[0];

  if (!title) throw new ApiError(400, "Video title is required");
  if (title.length > 120) throw new ApiError(400, "Video title must be 120 characters or fewer");
  if (description.length > 5000) throw new ApiError(400, "Description must be 5000 characters or fewer");
  if (!videoFile || !videoFile.mimetype.startsWith("video/")) {
    throw new ApiError(400, "A video file is required");
  }
  if (!thumbnailFile || !thumbnailFile.mimetype.startsWith("image/")) {
    throw new ApiError(400, "A thumbnail image is required");
  }

  let uploadedVideo;
  let uploadedThumbnail;
  try {
    uploadedVideo = await uploadOnCloudinary(videoFile.path, "video");
    uploadedThumbnail = await uploadOnCloudinary(thumbnailFile.path, "image");
    const videoUrl = uploadedVideo?.secure_url || uploadedVideo?.url;
    const thumbnailUrl = uploadedThumbnail?.secure_url || uploadedThumbnail?.url;
    if (!videoUrl) throw new ApiError(502, "Cloudinary did not return a URL for the video");
    if (!thumbnailUrl) throw new ApiError(502, "Cloudinary did not return a URL for the thumbnail");

    const video = await Video.create({
      videoFile: videoUrl,
      thumbnail: thumbnailUrl,
      videoPublicId: uploadedVideo.public_id,
      thumbnailPublicId: uploadedThumbnail.public_id,
      title,
      description,
      duration: Number(uploadedVideo.duration) || 0,
      owner: req.user._id,
    });
    await video.populate(videoDetails);
    return res.status(201).json(new ApiResponse(201, video, "Video uploaded"));
  } catch (error) {
    if (uploadedVideo?.public_id) {
      try {
        await deleteFromCloudinary(uploadedVideo.public_id, "video");
      } catch (cleanupError) {
        console.error("Failed to remove uploaded video after an error", cleanupError);
      }
    }
    if (uploadedThumbnail?.public_id) {
      try {
        await deleteFromCloudinary(uploadedThumbnail.public_id, "image");
      } catch (cleanupError) {
        console.error("Failed to remove uploaded thumbnail after an error", cleanupError);
      }
    }
    throw error;
  }
});

const getVideo = asyncHandler(async (req, res) => {
  const video = await Video.findOne({
    _id: req.params.videoId,
    isPublished: true,
  }).populate(videoDetails);
  if (!video) throw new ApiError(404, "Video not found");
  return res.status(200).json(new ApiResponse(200, video, "Video fetched"));
});

const recordVideoView = asyncHandler(async (req, res) => {
  const video = await Video.findOneAndUpdate(
    { _id: req.params.videoId, isPublished: true },
    { $inc: { views: 1 } },
    { new: true }
  ).select("_id");
  if (!video) throw new ApiError(404, "Video not found");

  if (req.user) {
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { watchHistory: video._id },
    });
    await User.findByIdAndUpdate(req.user._id, {
      $push: {
        watchHistory: {
          $each: [video._id],
          $position: 0,
          $slice: 100,
        },
      },
    });
  }
  return res.status(200).json(new ApiResponse(200, {}, "View recorded"));
});

const updateVideo = asyncHandler(async (req, res) => {
  const video = await Video.findOne({ _id: req.params.videoId, owner: req.user._id });
  if (!video) throw new ApiError(404, "Video not found");

  if (req.body.title !== undefined) {
    const title = String(req.body.title).trim();
    if (!title || title.length > 120) {
      throw new ApiError(400, "Title must be between 1 and 120 characters");
    }
    video.title = title;
  }
  if (req.body.description !== undefined) {
    const description = String(req.body.description).trim();
    if (description.length > 5000) throw new ApiError(400, "Description is too long");
    video.description = description;
  }
  if (req.body.isPublished !== undefined) {
    if (!["true", "false", true, false].includes(req.body.isPublished)) {
      throw new ApiError(400, "isPublished must be true or false");
    }
    video.isPublished = req.body.isPublished === true || req.body.isPublished === "true";
  }
  await video.save();
  await video.populate(videoDetails);
  return res.status(200).json(new ApiResponse(200, video, "Video updated"));
});

const deleteVideo = asyncHandler(async (req, res) => {
  const video = await Video.findOne({ _id: req.params.videoId, owner: req.user._id });
  if (!video) throw new ApiError(404, "Video not found");

  if (video.videoPublicId) await deleteFromCloudinary(video.videoPublicId, "video");
  if (video.thumbnailPublicId) await deleteFromCloudinary(video.thumbnailPublicId, "image");
  await video.deleteOne();
  return res.status(200).json(new ApiResponse(200, {}, "Video deleted"));
});

export {
  getVideos,
  searchVideos,
  getChannelVideos,
  getMyVideos,
  uploadVideo,
  getVideo,
  recordVideoView,
  updateVideo,
  deleteVideo,
};
