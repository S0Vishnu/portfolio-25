import { useState } from 'react';
import '../styles/Timeline.css';
import { HandGesture, MileStoneIcon, Shape2 } from '../assets/svg/iconsSvg';
import { timelineData } from '../data/timelineData';

const Timeline = () => {
    const [rocks, setRocks] = useState(0);

    return (
        <div className="timeline-page">
            {/* Top Section - Skills and Graphics */}
            <div className="timeline-top-section">
                {/* Stylized Person Graphic */}
                <div className="person-graphic" data-cursor-label="still me">
                    <Shape2 />
                </div>

                {/* Hand Gesture Graphic - Rock on */}
                <button
                    type="button"
                    className="hand-graphic"
                    aria-label="Rock on"
                    data-cursor-label="rock on"
                    onClick={() => setRocks((count) => count + 1)}
                >
                    <HandGesture />
                    {rocks > 0 && (
                        <span className="hand-note" key={rocks}>rock on</span>
                    )}
                </button>

                {/* Skill Labels */}
                <div className="skill-label pill-1">Front-End Alchemist</div>
                <div className="skill-label pill-2">Timeline Strategist</div>
                <div className="skill-label pill-3">Virtual Story Crafter</div>
                <div className="skill-label pill-4">Interface Stylist</div>
                <div className="skill-label pill-5 yellow-circle">
                    <svg className="sketch-ring" viewBox="0 0 200 86" preserveAspectRatio="none" aria-hidden="true">
                        <path d="M104 12c28-9 70-2 80 20 9 20-4 38-34 46-34 10-78 6-102-10C24 52 8 34 16 18 28-2 66 4 100 13c8 2 10 2 14 1" />
                        <path className="sketch-stroke-soft" d="M110 16c24-5 60 4 70 22 8 16-8 34-36 40-30 7-70 4-90-12C34 52 18 38 24 24 34 8 74 12 108 18" />
                    </svg>
                    Ui Designer
                </div>
                <div className="skill-label pill-6">Ux Designer</div>
            </div>

            {/* Bottom Section - Timeline */}
            <div className="timeline-bottom-section">
                <div className="timeline-container">
                    {timelineData.map((item, index) => (
                        <div
                            key={index}
                            className="timeline-item"
                        >
                            <div className="timeline-text">
                                <span className="timeline-date">{item.date}</span>
                                <span className="timeline-flag"><MileStoneIcon /></span>
                                <span className="timeline-location">{item.location}</span>
                            </div>
                            <div
                                className="timeline-image"
                                data-timeline-image={item.imageAlt}
                            >
                                <img
                                    src={item.imageSrc}
                                    alt={item.imageAlt}
                                    className="grayscale-image"
                                    loading="lazy"
                                    decoding="async"
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Timeline;
