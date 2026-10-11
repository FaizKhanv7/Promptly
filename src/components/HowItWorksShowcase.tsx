import OrbitImages from './OrbitImages';

const images: string[] = [
  "/info1.png",
  "/info2.png",
  "/info3.png",
  "/info4.png",
  "/info5.png",
];

const labels: string[] = [
  "Article",
  "Flashcards",
  "Minigame",
  "Short Videos",
  "Quiz",
];

export default function HowItWorksShowcase() {
  return (
    <div className="flex flex-col items-center w-full">
      <OrbitImages
        images={images}
        labels={labels}
        shape="ellipse"
        radiusX={420}
        radiusY={130}
        rotation={-8}
        duration={30}
        itemSize={200}
        responsive={true}
        radius={250}
        direction="normal"
        fill
        showPath
        paused={false}
        baseWidth={1000}
        pathColor="rgba(78, 112, 64, 0.2)"
      />
    </div>
  );
}
