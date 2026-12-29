import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { displayDomain, profile } from "@/data/profile";

export const ogSize = { width: 1200, height: 630 };

/** Two cuts of Special Gothic as static files, because the renderer can't read variable fonts. */
const asset = (path: string) => readFile(join(process.cwd(), "src/assets", path));
const assets = Promise.all([
  asset("fonts/special-gothic-wide.ttf"),
  asset("fonts/special-gothic-regular.ttf"),
  asset("og/lakehouse.jpg").then((file) => `data:image/jpeg;base64,${file.toString("base64")}`),
]);

/** The main projects keep the colours of their rooms. Same values as in work.css. */
const rooms: Record<string, { ground: string; lamp: string; words: string; quiet: string }> = {
  pylake: { ground: "#0b1c33", lamp: "#b4d8ff", words: "#eef5fd", quiet: "#b3c7dd" },
  medsarthi: { ground: "#0e4168", lamp: "#d3edff", words: "#f2f9fe", quiet: "#c6deef" },
  raew: { ground: "#15331f", lamp: "#dcef9f", words: "#f3f8ec", quiet: "#c0d3b8" },
  investiq: { ground: "#04110e", lamp: "#57f0c4", words: "#ecf8f4", quiet: "#a7c4bb" },
};

interface OgText {
  title: string;
  kicker?: string;
  /** A project's slug. Its image is set like the sign in its room. */
  room?: string;
}

/** Share images: the lake house at night, or a project's own room, with one line of text. */
export async function renderOg({ title, kicker, room }: OgText) {
  const [wide, regular, house] = await assets;
  const sign = room !== undefined;
  const place = (room && rooms[room]) || { ground: "#080e15", lamp: "#ffcf9c", words: "#eef3f7", quiet: "#b6c3cf" };
  const size = sign ? (title.length > 22 ? 84 : title.length > 12 ? 112 : 152) : title.length > 60 ? 50 : title.length > 34 ? 56 : 64;

  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          display: "flex",
          width: "100%",
          height: "100%",
          background: place.ground,
          color: place.words,
          fontFamily: "Special Gothic",
        }}
      >
        {sign ? (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: 1200,
              height: 420,
              borderTop: `8px solid ${place.lamp}`,
              backgroundImage: `linear-gradient(${place.lamp}59, ${place.lamp}26 14%, ${place.lamp}0d 48%, ${place.lamp}00)`,
            }}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img alt="" width={1200} height={630} src={house} style={{ position: "absolute", top: 0, left: 0 }} />
        )}
        {sign ? null : (
          // The sky is bright above the water, too bright for the small words
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: 1200,
              height: 630,
              backgroundImage: `linear-gradient(90deg, ${place.ground}a6 24%, ${place.ground}00 60%)`,
            }}
          />
        )}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: sign ? 1200 : 760,
            padding: "64px 72px 56px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", fontFamily: "Special Gothic Wide", fontSize: 28 }}>
            <svg width="42" height="42" viewBox="0 0 32 32" fill="none">
              <path d="M28 6H4.5v20H15V16h-5" stroke={place.words} strokeWidth="3" />
              <path d="M21.5 6v21.5" stroke={place.words} strokeWidth="3" />
            </svg>
            <span style={{ marginLeft: 18 }}>{profile.name}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                fontFamily: "Special Gothic Wide",
                fontSize: size,
                lineHeight: sign ? 0.98 : 1.1,
                letterSpacing: sign ? "-0.03em" : "-0.02em",
              }}
            >
              {title}
            </div>
            {kicker ? (
              <div style={{ marginTop: 26, maxWidth: 820, fontSize: sign ? 32 : 26, lineHeight: 1.3, color: place.quiet }}>
                {kicker}
              </div>
            ) : null}
          </div>
          <div style={{ fontSize: 26, color: place.quiet }}>{displayDomain}</div>
        </div>
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: "Special Gothic", data: regular, weight: 400 },
        { name: "Special Gothic Wide", data: wide, weight: 400 },
      ],
    },
  );
}
