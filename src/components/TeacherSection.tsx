import { ArrowRight, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import TeacherPreview from './TeacherPreview';
import './landing.css';

const BENEFITS = [
  'Class overview and roster heatmap',
  'Common misconceptions, flagged',
  'Hands-on teaching labs',
];

export default function TeacherSection() {
  return (
    <section className="teacher-section keep-white" aria-labelledby="teacher-heading">
      <div className="teacher-section__panel">
        <svg className="teacher-section__landscape" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <path fill="#1C4B36" d="M-130 230C170 100 270 240 290 390S450 540 540 660 600 900 600 1000H-130Z" />
          <path fill="#326849" d="M-90 580C90 450 180 580 190 720S330 750 390 870V1000H-90Z" />
          <path fill="#1C4B36" d="M1020-100C990 130 1140 180 1240 220s80 270 270 290 240-120 240-120V-100Z" />
          <path fill="#3C7150" d="M1350-80c-40 220 110 280 330 270V-80Z" />
        </svg>
        <div className="teacher-section__content">
          <div className="teacher-section__grid">
            <div data-tour-target="teachers" className="teacher-section__copy scroll-mt-24">
              <p className="teacher-section__eyebrow"><span aria-hidden="true" />For teachers</p>
              <h2 id="teacher-heading">Run it with your class</h2>
              <p className="teacher-section__intro">See who’s stuck and what to teach next.</p>
              <ul className="teacher-section__benefits">
                {BENEFITS.map((point) => (
                  <li key={point}><Check aria-hidden="true" strokeWidth={2.5} /><span>{point}</span></li>
                ))}
              </ul>
              <div className="teacher-section__actions">
                <Link to="/teacher" className="teacher-section__primary">
                  Open the teacher workspace <ArrowRight aria-hidden="true" />
                </Link>
                <Link to="/explore/teachers" className="teacher-section__secondary">Teacher guide</Link>
              </div>
            </div>
            <div className="teacher-section__photo">
              <img src="/images/teacher-whiteboard.jpg" alt="A smiling teacher at a whiteboard" loading="lazy" width="960" height="740" />
            </div>
          </div>
          <div className="teacher-section__preview">
            <p className="sr-only">Example teacher workspace showing module completion for a sample class of 28 students and common misconceptions.</p>
            <TeacherPreview />
          </div>
        </div>
      </div>
    </section>
  );
}
