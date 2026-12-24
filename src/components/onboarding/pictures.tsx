import Svg, { Circle, Path, Rect } from "react-native-svg";

const FILL = { width: "100%", height: "100%", viewBox: "0 0 170 150", preserveAspectRatio: "xMidYMid slice" };

/** The four photos of the example Rally, and the cover of the example song. */
export const BREAKFAST = [
  {
    name: "A fried egg",
    picture: (
      <Svg {...FILL}>
        <Rect width={170} height={150} fill="#B9C7BE" />
        <Circle cx={85} cy={75} r={58} fill="#F7F5F0" />
        <Path
          d="M55 66c6-22 34-22 44-10s27 11 20 29-23 11-35 18-37-12-29-37z"
          fill="#FFFFFF"
          stroke="#E4DFD2"
          strokeWidth={2}
        />
        <Circle cx={86} cy={78} r={14} fill="#F2A81D" />
      </Svg>
    ),
  },
  {
    name: "A cup of coffee",
    picture: (
      <Svg {...FILL}>
        <Rect width={170} height={150} fill="#8A5A3C" />
        <Circle cx={80} cy={75} r={50} fill="#F1ECE4" />
        <Rect x={122} y={66} width={34} height={18} rx={9} fill="#F1ECE4" />
        <Circle cx={80} cy={75} r={39} fill="#3B2415" />
        <Path
          d="M80 98c-14-10-20-17-20-25a10 10 0 0 1 20-3 10 10 0 0 1 20 3c0 8-6 15-20 25z"
          fill="#D9B48A"
        />
      </Svg>
    ),
  },
  {
    name: "Toast with butter",
    picture: (
      <Svg {...FILL}>
        <Rect width={170} height={150} fill="#D97B5B" />
        <Path
          d="M40 48c0-16 14-24 45-24s45 8 45 24c0 8-6 11-6 16v54a8 8 0 0 1-8 8H54a8 8 0 0 1-8-8V64c0-5-6-8-6-16z"
          fill="#8F5525"
        />
        <Path
          d="M49 49c0-10 11-16 36-16s36 6 36 16c0 7-6 9-6 16v52H55V65c0-7-6-9-6-16z"
          fill="#E9BC7C"
        />
        <Rect
          x={70}
          y={66}
          width={32}
          height={26}
          rx={5}
          transform="rotate(-12 86 79)"
          fill="#FBE48A"
        />
      </Svg>
    ),
  },
  {
    name: "A bowl of berries",
    picture: (
      <Svg {...FILL}>
        <Rect width={170} height={150} fill="#2F5C9E" />
        <Circle cx={85} cy={75} r={56} fill="#FFFFFF" />
        <Circle cx={85} cy={75} r={46} fill="#F3E8DA" />
        <Circle cx={66} cy={62} r={11} fill="#C22F4B" />
        <Circle cx={92} cy={54} r={10} fill="#3C3F7D" />
        <Circle cx={108} cy={76} r={11} fill="#C22F4B" />
        <Circle cx={78} cy={88} r={10} fill="#3C3F7D" />
        <Circle cx={98} cy={98} r={10} fill="#C22F4B" />
      </Svg>
    ),
  },
];

export function SongCover({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 112 112">
      <Rect width={112} height={112} fill="#D9482B" />
      <Circle cx={56} cy={62} r={30} fill="#F6C445" />
      <Rect y={62} width={112} height={50} fill="#1F2A44" />
    </Svg>
  );
}
