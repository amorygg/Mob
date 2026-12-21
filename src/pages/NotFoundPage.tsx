import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';

export function NotFoundPage() {
  return (
    <Layout>
      <div className="min-h-[55vh] flex items-center justify-center">
        <div className="mc-panel p-8 max-w-md w-full text-center space-y-4">
          <div className="font-pixel-title text-3xl text-[#ff6666] pixel-shadow">404</div>
          <h1 className="font-pixel-title text-sm text-white">YOU FELL OUT OF THE WORLD</h1>
          <p className="text-xl text-[#b6cfb2]">
            Looks like this chunk hasn&apos;t generated yet — or a Zombie chewed through the link.
          </p>
          <Link to="/" className="mc-btn mc-btn-green px-5 py-3 text-xs">
            Respawn at Spawn (Home)
          </Link>
        </div>
      </div>
    </Layout>
  );
}
