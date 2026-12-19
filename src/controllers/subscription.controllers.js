import { User } from "../models/user.models.js";
import { Video } from "../models/video.models.js";
import { Subscription } from "../models/subscription.models.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const getSubscriptions = asyncHandler(async (req, res) => {
  const subscriptions = await Subscription.find({ subscriber: req.user._id })
    .populate("channel", "fullname username avatar coverImage")
    .sort({ createdAt: -1 })
    .lean();
  return res.status(200).json(new ApiResponse(200, subscriptions, "Subscriptions fetched"));
});

const getSubscriptionFeed = asyncHandler(async (req, res) => {
  const subscriptions = await Subscription.find({ subscriber: req.user._id }).select("channel");
  const channels = subscriptions.map((subscription) => subscription.channel);
  const videos = await Video.find({ owner: { $in: channels }, isPublished: true })
    .populate("owner", "fullname username avatar")
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  return res.status(200).json(new ApiResponse(200, videos, "Subscription feed fetched"));
});

const getSubscriptionStatus = asyncHandler(async (req, res) => {
  const isSubscribed = Boolean(
    await Subscription.exists({
      subscriber: req.user._id,
      channel: req.params.channelId,
    })
  );
  return res.status(200).json(
    new ApiResponse(200, { isSubscribed }, "Subscription status fetched")
  );
});

const subscribeToChannel = asyncHandler(async (req, res) => {
  const channel = await User.findById(req.params.channelId).select("_id");
  if (!channel) throw new ApiError(404, "Channel not found");
  if (channel._id.equals(req.user._id)) {
    throw new ApiError(400, "You cannot subscribe to your own channel");
  }

  await Subscription.updateOne(
    { subscriber: req.user._id, channel: channel._id },
    { $setOnInsert: { subscriber: req.user._id, channel: channel._id } },
    { upsert: true }
  );
  return res.status(200).json(new ApiResponse(200, { isSubscribed: true }, "Subscribed"));
});

const unsubscribeFromChannel = asyncHandler(async (req, res) => {
  await Subscription.deleteOne({
    subscriber: req.user._id,
    channel: req.params.channelId,
  });
  return res.status(200).json(new ApiResponse(200, { isSubscribed: false }, "Unsubscribed"));
});

export {
  getSubscriptions,
  getSubscriptionFeed,
  getSubscriptionStatus,
  subscribeToChannel,
  unsubscribeFromChannel,
};
