import ObjectDetector from './components/ObjectDetector';

export default function Home() {
  return (
    <div className="min-h-screen py-12" style={{ background: 'var(--color-bg-primary)' }}>
      <ObjectDetector />
    </div>
  );
}
