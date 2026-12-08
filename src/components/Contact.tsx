import { useState } from 'react';
import '../styles/Contact.css';
import ResumePreview from './ResumePreview';

const Contact = () => {
  const [resumeOpen, setResumeOpen] = useState(false);

  return (
    <section id="contact">
      <div className="contact-container">
        <p className="line-1">I am thrilled to answer <br />
          to your next project.</p>

        <div className="block">

          <a href="mailto:vishnus.connect@gmail.com" className="email">
            vishnus.connect@gmail.com
          </a>

          <button type="button" className="resume" onClick={() => setResumeOpen(true)}>
            view resume
          </button>
        </div>
      </div>
      {resumeOpen && <ResumePreview onClose={() => setResumeOpen(false)} />}
    </section>
  );
};

export default Contact;

