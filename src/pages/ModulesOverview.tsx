import NeuralModuleMap from '../components/NeuralModuleMap';
import LabLibrary from '../components/labs/LabLibrary';

export default function ModulesOverview() {
  return (
    <section className="relative isolate min-h-screen px-6 pb-32 pt-28 sm:px-8 md:pt-32">
      <h1 className="sr-only">Modules</h1>
      <div className="relative mx-auto max-w-6xl">
        <NeuralModuleMap />
        <LabLibrary />
      </div>
    </section>
  );
}
