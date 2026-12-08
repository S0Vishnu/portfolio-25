import srec from '../assets/images/timeline/srec.png';
import aalai from '../assets/images/timeline/aalai.png';
import hexr from '../assets/images/timeline/hexr.png';

export interface TimelineItem {
  date: string;
  location: string;
  imageSrc: string;
  imageAlt: string;
}

export const timelineData: TimelineItem[] = [
  {
    date: '2019 - 2022',
    location: 'cse, B.E., cbe',
    imageSrc: srec,
    imageAlt: 'Sri Ramakrishna Engineering College',
  },
  {
    date: '2022 - 2026',
    location: 'ui/ux dev, Chennai',
    imageSrc: hexr,
    imageAlt: 'HEXR Factory',
  },
  {
    date: '2026 - Now',
    location: 'product owner, Chennai',
    imageSrc: aalai,
    imageAlt: 'Aalai Immersive Tech',
  },
];
