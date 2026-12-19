import { Playlist } from "../models/playlist.models.js";
import { Video } from "../models/video.models.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const playlistVideos = {
  path: "videos",
  populate: { path: "owner", select: "fullname username avatar" },
};

const getPlaylists = asyncHandler(async (req, res) => {
  const playlists = await Playlist.find({ owner: req.user._id })
    .populate(playlistVideos)
    .sort({ updatedAt: -1 });
  return res.status(200).json(new ApiResponse(200, playlists, "Playlists fetched"));
});

const createPlaylist = asyncHandler(async (req, res) => {
  const name = String(req.body.name || "").trim();
  const description = String(req.body.description || "").trim();
  if (!name) throw new ApiError(400, "Playlist name is required");
  if (name.length > 80) throw new ApiError(400, "Playlist name must be 80 characters or fewer");
  if (description.length > 500) throw new ApiError(400, "Description must be 500 characters or fewer");

  const playlist = await Playlist.create({
    name,
    description,
    owner: req.user._id,
  });
  return res.status(201).json(new ApiResponse(201, playlist, "Playlist created"));
});

const getPlaylist = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findOne({
    _id: req.params.playlistId,
    owner: req.user._id,
  }).populate(playlistVideos);
  if (!playlist) throw new ApiError(404, "Playlist not found");
  return res.status(200).json(new ApiResponse(200, playlist, "Playlist fetched"));
});

const updatePlaylist = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findOne({
    _id: req.params.playlistId,
    owner: req.user._id,
  });
  if (!playlist) throw new ApiError(404, "Playlist not found");

  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();
    if (!name || name.length > 80) {
      throw new ApiError(400, "Playlist name must be between 1 and 80 characters");
    }
    playlist.name = name;
  }
  if (req.body.description !== undefined) {
    const description = String(req.body.description).trim();
    if (description.length > 500) throw new ApiError(400, "Description is too long");
    playlist.description = description;
  }
  await playlist.save();
  await playlist.populate(playlistVideos);
  return res.status(200).json(new ApiResponse(200, playlist, "Playlist updated"));
});

const deletePlaylist = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findOneAndDelete({
    _id: req.params.playlistId,
    owner: req.user._id,
  });
  if (!playlist) throw new ApiError(404, "Playlist not found");
  return res.status(200).json(new ApiResponse(200, {}, "Playlist deleted"));
});

const addVideoToPlaylist = asyncHandler(async (req, res) => {
  const [playlist, video] = await Promise.all([
    Playlist.findOne({ _id: req.params.playlistId, owner: req.user._id }),
    Video.findOne({
      _id: req.params.videoId,
      $or: [{ isPublished: true }, { owner: req.user._id }],
    }).select("_id"),
  ]);
  if (!playlist) throw new ApiError(404, "Playlist not found");
  if (!video) throw new ApiError(404, "Video not found");

  await Playlist.updateOne(
    { _id: playlist._id },
    { $addToSet: { videos: video._id } }
  );
  const updated = await Playlist.findById(playlist._id).populate(playlistVideos);
  return res.status(200).json(new ApiResponse(200, updated, "Video added to playlist"));
});

const removeVideoFromPlaylist = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findOneAndUpdate(
    { _id: req.params.playlistId, owner: req.user._id },
    { $pull: { videos: req.params.videoId } },
    { new: true }
  ).populate(playlistVideos);
  if (!playlist) throw new ApiError(404, "Playlist not found");
  return res.status(200).json(new ApiResponse(200, playlist, "Video removed from playlist"));
});

export {
  getPlaylists,
  createPlaylist,
  getPlaylist,
  updatePlaylist,
  deletePlaylist,
  addVideoToPlaylist,
  removeVideoFromPlaylist,
};
