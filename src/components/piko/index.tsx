import { HumanDinosaur } from 'react-kawaii';

type Props = {
  size?: number;
  mood?: 'shocked' | 'happy' | 'blissful' | 'lovestruck' | 'excited' | 'ko';
};

export default function Piko({ size, mood = 'happy' }: Props) {
  return <HumanDinosaur size={size} mood={mood} color="#a6e191" />;
}
