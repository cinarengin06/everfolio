import Svg, { Path, G, Rect, Circle } from "react-native-svg";
export function AlbumArt() {
  return (
    <Svg accessible={false} width="100%" height={116} viewBox="0 0 300 124">
      <Path
        fill="#FFE2C3"
        d="M30 99Q-1 67 54 61Q69 9 135 47Q206 2 233 52Q300 78 265 99Q158 123 30 99"
      />
      <Path
        d="M78 101Q40 94 43 73Q71 72 78 101M241 69Q243 36 264 32Q268 51 241 69"
        fill="#88BEA7"
      />
      <Path
        d="M49 51l-8 -9M66 42l-1 -13M230 32l8 -16M247 30l11 -6"
        stroke="#FFB14F"
        strokeWidth={5}
        strokeLinecap="round"
      />
      {[0, 1].map((i) => (
        <G
          key={i}
          transform={
            i ? "translate(148 12) rotate(10)" : "translate(63 30) rotate(-11)"
          }
        >
          <Rect
            y={3}
            width={92}
            height={96}
            rx={6}
            fill="#D48954"
            opacity={0.19}
          />
          <Rect width={92} height={96} rx={6} fill="#FFFEFA" />
          <Rect
            x={7}
            y={7}
            width={78}
            height={67}
            rx={3}
            fill={i ? "#FFE2C3" : "#B8DCF4"}
          />
          <Circle cx={61} cy={25} r={10} fill={i ? "#FF9770" : "#FFE08A"} />
          <Path
            d="M7 48Q23 24 52 52L85 40V74H7Z"
            fill={i ? "#FFBA75" : "#7DB1A7"}
          />
          <Path
            d="M7 56Q25 68 52 53T85 54V74H7Z"
            fill={i ? "#F48267" : "#497E95"}
          />
        </G>
      ))}
      <Path
        fill="#FF6F61"
        d="M144 113C106 90 134 71 144 88C159 71 183 93 144 113"
      />
    </Svg>
  );
}
