"use client";

import React from "react";

import type { MediaPreviewState } from "@/components/common/MediaPreviewModal";
import type { HospitalEventMedia } from "@/lib/hospital-event/list";
import type { HospitalEventApiItem } from "@/lib/hospital-event/list";
import {
  emptyBeforeAfterPhoto,
  mapBeforeAfterPhotos,
  type HospitalEventBeforeAfterPhoto,
} from "@/lib/hospital-event/before-after-photos";

export function useHospitalEventMediaState() {
  const [beforeAfterPhotos, setBeforeAfterPhotos] = React.useState<HospitalEventBeforeAfterPhoto[]>(() => [
    emptyBeforeAfterPhoto(),
  ]);
  const [thumbnailImage, setThumbnailImage] = React.useState<File | null>(null);
  const [eventPageImage, setEventPageImage] = React.useState<File | null>(null);
  const [existingThumbnailImage, setExistingThumbnailImage] = React.useState<HospitalEventMedia | null>(null);
  const [existingEventPageImage, setExistingEventPageImage] = React.useState<HospitalEventMedia | null>(null);
  const [previewMedia, setPreviewMedia] = React.useState<MediaPreviewState | null>(null);
  const [isAppPreviewOpen, setIsAppPreviewOpen] = React.useState(false);
  const [uploadWarning, setUploadWarning] = React.useState<string | null>(null);

  const applyExistingMedia = React.useCallback(
    (
      thumbnail: HospitalEventMedia | null | undefined,
      eventPage: HospitalEventMedia | null | undefined,
      photos?: HospitalEventApiItem["before_after_photos"],
    ) => {
      setThumbnailImage(null);
      setEventPageImage(null);
      setExistingThumbnailImage(thumbnail ?? null);
      setExistingEventPageImage(eventPage ?? null);
      const mapped = mapBeforeAfterPhotos(photos);
      setBeforeAfterPhotos(mapped.length ? mapped : [emptyBeforeAfterPhoto()]);
    },
    [],
  );

  const openAppPreview = React.useCallback(() => {
    setIsAppPreviewOpen(true);
  }, []);

  const changeThumbnailImage = React.useCallback((file: File | null) => {
    setThumbnailImage(file);
    if (!file) setExistingThumbnailImage(null);
  }, []);

  const changeEventPageImage = React.useCallback((file: File | null) => {
    setEventPageImage(file);
    if (!file) setExistingEventPageImage(null);
  }, []);

  const closeAppPreview = React.useCallback(() => {
    setIsAppPreviewOpen(false);
  }, []);

  const closePreviewMedia = React.useCallback(() => {
    setPreviewMedia(null);
  }, []);

  const closeUploadWarning = React.useCallback(() => {
    setUploadWarning(null);
  }, []);

  return {
    beforeAfterPhotos,
    setBeforeAfterPhotos,
    thumbnailImage,
    setThumbnailImage: changeThumbnailImage,
    eventPageImage,
    setEventPageImage: changeEventPageImage,
    existingThumbnailImage,
    existingEventPageImage,
    previewMedia,
    setPreviewMedia,
    isAppPreviewOpen,
    openAppPreview,
    closeAppPreview,
    uploadWarning,
    setUploadWarning,
    closeUploadWarning,
    applyExistingMedia,
    closePreviewMedia,
  };
}
