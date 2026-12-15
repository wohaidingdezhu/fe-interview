import { learningPaths, learningPathHref } from './learning-paths';
import { NavigationLink as Link, type Navigate } from './NavigationLink';

export const LearningPathLinks = ({ navigate }: { navigate: Navigate }) => (
  <nav className="path-entry-links" aria-label="学习路径">
    {learningPaths.map(path => <Link key={path.id} navigate={navigate} href={learningPathHref(path)}>
      查看 {path.subject} 学习路径 →
    </Link>)}
  </nav>
);
