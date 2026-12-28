import type Hls from "hls.js";
import type {
  LoaderCallbacks,
  LoaderConfiguration,
  LoaderContext,
} from "hls.js";
import { useEffect, useRef, type VideoHTMLAttributes } from "react";

type PlyrInstance = {
  destroy(): void;
  play(): Promise<unknown> | void;
};

export interface HlsVideoPlayerProps extends VideoHTMLAttributes<HTMLVideoElement> {
  src: string;
  plyrControls?: string[];
  plyrSettings?: string[];
  nativeOnly?: boolean;
}

const DEFAULT_CONTROLS: string[] = [
  "play-large",
  "play",
  "progress",
  "current-time",
  "mute",
  "volume",
  "captions",
  "settings",
  "pip",
  "airplay",
  "fullscreen",
];

const DEFAULT_SETTINGS: string[] = ["quality", "speed"];

export default function HlsVideoPlayer({
  src,
  className = "",
  autoPlay,
  muted,
  poster,
  playsInline = true,
  controls = true,
  title,
  children,
  plyrControls = DEFAULT_CONTROLS,
  plyrSettings = DEFAULT_SETTINGS,
  nativeOnly = false,
  ...rest
}: HlsVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!videoRef.current || nativeOnly) return;

    let isMounted = true;
    let player: PlyrInstance | null = null;
    let hls: Hls | null = null;

    const setupPlayer = async () => {
      const video = videoRef.current;
      if (!video) return;

      video.muted = Boolean(muted);
      video.playsInline = playsInline;
      video.controls = controls;

      const [{ default: Plyr }, { default: HlsClass }] = await Promise.all([
        import("plyr"),
        import("hls.js"),
      ]);

      if (!isMounted || !videoRef.current) return;

      const isHlsSource = /\.m3u8($|\?)/.test(src);
      const canUseNativeHls = video.canPlayType(
        "application/vnd.apple.mpegurl"
      );

      if (isHlsSource && !canUseNativeHls && HlsClass.isSupported()) {
        const Loader = class extends HlsClass.DefaultConfig.loader {
          resolveURL(url: string, baseUrl: string) {
            if (/^https?:/i.test(url)) return new URL(url).href;
            return new URL(url, new URL(baseUrl)).href;
          }

          load(
            context: LoaderContext,
            config: LoaderConfiguration,
            callbacks: LoaderCallbacks<LoaderContext>
          ) {
            if (context.url && "baseurl" in context && context.baseurl) {
              context.url = this.resolveURL(
                context.url,
                context.baseurl as string
              );
            }
            return super.load(context, config, callbacks);
          }
        };

        hls = new HlsClass({
          enableWorker: true,
          lowLatencyMode: false,
          backBufferLength: 90,
          autoStartLoad: Boolean(autoPlay),
          maxBufferLength: 30,
          maxMaxBufferLength: 60,
          loader: Loader,
        });

        hls.loadSource(src);
        hls.attachMedia(video);

        if (!autoPlay) {
          video.addEventListener("play", () => hls?.startLoad(), {
            once: true,
          });
        }

        hls.on(HlsClass.Events.MANIFEST_PARSED, () => {
          if (!hls || player) return;
          const availableQualities = hls.levels.map((level) => level.height);
          hls.currentLevel = -1;

          player = new Plyr(video, {
            iconUrl: "/plyr.svg",
            controls: controls ? plyrControls : [],
            autoplay: Boolean(autoPlay),
            muted: Boolean(muted),
            settings: plyrSettings,
            quality: {
              default: availableQualities[availableQualities.length - 1] ?? 720,
              options: availableQualities,
              forced: true,
              onChange: (newQuality: number) => {
                if (!hls) return;
                hls.levels.forEach((level, levelIndex) => {
                  if (level.height === newQuality && hls) {
                    hls.currentLevel = levelIndex;
                  }
                });
              },
            },
            fullscreen: { enabled: true, fallback: true, iosNative: false },
          });
        });

        hls.on(HlsClass.Events.ERROR, (_event, data) => {
          if (!hls || !data.fatal) return;
          if (data.type === HlsClass.ErrorTypes.NETWORK_ERROR) {
            hls.startLoad();
          } else if (data.type === HlsClass.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
          } else {
            hls.destroy();
            hls = null;
          }
        });
      } else {
        video.src = src;
        player = new Plyr(video, {
          iconUrl: "/plyr.svg",
          controls: controls ? plyrControls : [],
          autoplay: Boolean(autoPlay),
          muted: Boolean(muted),
          settings: canUseNativeHls
            ? plyrSettings.filter((s) => s !== "quality")
            : plyrSettings,
          fullscreen: { enabled: true, fallback: true, iosNative: false },
        });
      }
    };

    void setupPlayer();

    return () => {
      isMounted = false;
      player?.destroy();
      hls?.destroy();
    };
  }, [
    src,
    autoPlay,
    controls,
    muted,
    nativeOnly,
    playsInline,
    plyrControls,
    plyrSettings,
  ]);

  return (
    <div
      className={`not-prose relative my-7 w-full overflow-hidden rounded-lg border border-border ${className}`.trim()}
    >
      <video
        ref={videoRef}
        poster={poster}
        title={title}
        aria-label={title ?? "Video player"}
        playsInline={playsInline}
        preload="metadata"
        muted={muted}
        {...rest}
      >
        <track kind="captions" />
        {children}
        <p>Your browser does not support embedded videos.</p>
      </video>
    </div>
  );
}
