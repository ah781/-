CREATE TABLE IF NOT EXISTS public_media_thumbnails (
  digest CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  bytes LONGBLOB NOT NULL,
  FOREIGN KEY (digest) REFERENCES public_media(digest) ON DELETE CASCADE
) ENGINE=InnoDB
