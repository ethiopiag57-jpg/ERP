import { useEffect, useState } from 'react';
import {
  FaInstagram, FaFacebook, FaLinkedin, FaYoutube,
  FaTwitter, FaArrowRight, FaExternalLinkAlt, FaPlay,
} from 'react-icons/fa';
import { SiTiktok } from 'react-icons/si';
import images from '../assets';
import { useReveal } from '../hooks/useReveal';

// ── Types ────────────────────────────────────────────────────────────────────
interface SocialLinks {
  instagram_url: string;
  facebook_url:  string;
  tiktok_url:    string;
  linkedin_url:  string;
  twitter_url:   string;
  youtube_url:   string;
}

interface LivePost {
  id:         string;
  media_type: string;   // IMAGE | VIDEO | CAROUSEL_ALBUM
  image_url:  string;
  video_url:  string | null;
  permalink:  string;
  caption:    string;
  timestamp:  string;
  source:     string;
}

interface StoryPost {
  id:             number;
  image_file_url: string | null;
  image_url:      string;
  caption:        string;
  hashtag:        string;
  link:           string;
}

// ── Static fallback gallery ──────────────────────────────────────────────────
const GALLERY = [
  { img: images.Room1ImgLg, tag: '#BloomAddis'           },
  { img: images.Room2ImgLg, tag: '#LuxuryEthiopia'       },
  { img: images.Room3ImgLg, tag: '#AddisAbaba'            },
  { img: images.Room4ImgLg, tag: '#BloomHotel'            },
  { img: images.Room6ImgLg, tag: '#EthiopianHospitality'  },
  { img: images.Room7ImgLg, tag: '#TravelAfrica'          },
  { img: images.Room5ImgLg, tag: '#HotelLife'             },
  { img: images.Room8ImgLg, tag: '#BloomAddis'            },
];

const STAGGER = ['stagger-1','stagger-2','stagger-3','stagger-4',
                 'stagger-5','stagger-1','stagger-2','stagger-3'];

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

export default function InstagramFeed() {
  const ref = useReveal<HTMLElement>();

  const [links, setLinks] = useState<SocialLinks>({
    instagram_url: '#', facebook_url: '#', tiktok_url: '#',
    linkedin_url:  '#', twitter_url:  '#', youtube_url: '#',
  });

  // Live Instagram posts from the backend proxy
  const [livePosts,  setLivePosts]  = useState<LivePost[]>([]);
  // Admin-managed story posts
  const [storyPosts, setStoryPosts] = useState<StoryPost[]>([]);

  useEffect(() => {
    // Social links
    fetch(`${API_BASE}/config/hotel-settings/`)
      .then(r => (r.ok ? r.json() : {}))
      .then((d: Partial<SocialLinks>) => {
        setLinks({
          instagram_url: d.instagram_url || '#',
          facebook_url:  d.facebook_url  || '#',
          tiktok_url:    d.tiktok_url    || '#',
          linkedin_url:  d.linkedin_url  || '#',
          twitter_url:   d.twitter_url   || '#',
          youtube_url:   d.youtube_url   || '#',
        });
      })
      .catch(() => {});

    // Live Instagram posts (proxied + cached by backend)
    fetch(`${API_BASE}/config/social-feed/posts/`)
      .then(r => (r.ok ? r.json() : {}))
      .then((data: { instagram?: LivePost[] }) => {
        setLivePosts(data.instagram ?? []);
      })
      .catch(() => {});

    // Admin-managed story posts
    fetch(`${API_BASE}/config/story-posts/`)
      .then(r => (r.ok ? r.json() : []))
      .then((data: StoryPost[] | { results?: StoryPost[] }) => {
        setStoryPosts(Array.isArray(data) ? data : (data.results ?? []));
      })
      .catch(() => {});
  }, []);

  // ── Social platform buttons ───────────────────────────────────────────────
  const socials = [
    {
      key:   'instagram',
      icon:  FaInstagram,
      label: 'Instagram',
      url:   links.instagram_url,
      color: 'hover:bg-gradient-to-br hover:from-[#f9ce34] hover:via-[#ee2a7b] hover:to-[#6228d7]',
      bg:    'bg-gradient-to-br from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]',
    },
    {
      key:   'facebook',
      icon:  FaFacebook,
      label: 'Facebook',
      url:   links.facebook_url,
      color: 'hover:bg-[#1877f2]',
      bg:    'bg-[#1877f2]',
    },
    {
      key:   'tiktok',
      icon:  SiTiktok,
      label: 'TikTok',
      url:   links.tiktok_url,
      color: 'hover:bg-black',
      bg:    'bg-black',
    },
    {
      key:   'linkedin',
      icon:  FaLinkedin,
      label: 'LinkedIn',
      url:   links.linkedin_url,
      color: 'hover:bg-[#0a66c2]',
      bg:    'bg-[#0a66c2]',
    },
    {
      key:   'twitter',
      icon:  FaTwitter,
      label: 'X / Twitter',
      url:   links.twitter_url,
      color: 'hover:bg-black',
      bg:    'bg-black',
    },
    {
      key:   'youtube',
      icon:  FaYoutube,
      label: 'YouTube',
      url:   links.youtube_url,
      color: 'hover:bg-[#ff0000]',
      bg:    'bg-[#ff0000]',
    },
  ].filter(s => s.url && s.url !== '#');

  // When live Instagram posts exist, use them as the main grid.
  // Otherwise fall back to the static room-photo gallery.
  const showLiveGrid = livePosts.length > 0;

  return (
    <section ref={ref} className="py-20 bg-white">
      <div className="container mx-auto max-w-7xl px-4 lg:px-0">

        {/* ── Header ─────────────────────────────────────────────────── */}
        <div className="reveal flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <span className="section-label">Social Gallery</span>
            <h2 className="font-primary text-[40px]">Follow Our Story</h2>
          </div>
          {links.instagram_url !== '#' && (
            <a
              href={links.instagram_url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 font-tertiary uppercase tracking-[3px] text-xs text-accent hover:gap-3 transition-all"
            >
              <FaInstagram className="text-base" /> @BloomAddisHotel
              <FaArrowRight className="text-[9px]" />
            </a>
          )}
        </div>

        {/* ── Live Instagram grid (real posts) ───────────────────────── */}
        {showLiveGrid && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 mb-10">
            {livePosts.map((post, i) => (
              <a
                key={post.id}
                href={post.permalink || (links.instagram_url !== '#' ? links.instagram_url : undefined)}
                target="_blank"
                rel="noreferrer"
                className={`reveal ${STAGGER[i % STAGGER.length]} relative aspect-square overflow-hidden group block`}
              >
                {post.image_url ? (
                  <img
                    src={post.image_url}
                    alt={post.caption || 'Instagram post'}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                ) : (
                  <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                    <FaPlay className="text-gray-300 text-3xl" />
                  </div>
                )}

                {/* Video badge */}
                {post.media_type === 'VIDEO' && (
                  <div className="absolute top-2 right-2 w-7 h-7 bg-black/60 rounded-full flex items-center justify-center">
                    <FaPlay className="text-white text-[10px] ml-0.5" />
                  </div>
                )}

                {/* Hover overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#1a0f05]/0 to-transparent
                  group-hover:from-[#1a0f05]/70 transition-all duration-500 flex flex-col items-center justify-end p-4">
                  <FaInstagram className="text-white text-xl opacity-0 group-hover:opacity-100 transition-all duration-300 mb-1.5" />
                  {post.caption && (
                    <p className="text-white text-[10px] text-center font-tertiary opacity-0
                      group-hover:opacity-100 transition-all duration-300 delay-75 line-clamp-2">
                      {post.caption}
                    </p>
                  )}
                </div>
              </a>
            ))}
          </div>
        )}

        {/* ── Static fallback grid (shown when no live posts) ─────────── */}
        {!showLiveGrid && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 mb-10">
            {GALLERY.map(({ img, tag }, i) => (
              <a
                key={tag + i}
                href={links.instagram_url !== '#' ? links.instagram_url : undefined}
                target="_blank"
                rel="noreferrer"
                className={`reveal ${STAGGER[i]} relative aspect-square overflow-hidden group block`}
              >
                <img
                  src={img}
                  alt="Gallery post"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1a0f05]/0 to-transparent
                  group-hover:from-[#1a0f05]/70 transition-all duration-500 flex flex-col items-center justify-end p-4">
                  <FaInstagram className="text-white text-xl opacity-0 group-hover:opacity-100 transition-all duration-300 mb-1.5" />
                  <p className="text-white text-xs text-center font-tertiary opacity-0
                    group-hover:opacity-100 transition-all duration-300 delay-75">
                    {tag}
                  </p>
                </div>
              </a>
            ))}
          </div>
        )}

        {/* ── Recent Story Posts (admin-managed) ──────────────────────── */}
        {storyPosts.length > 0 && (
          <div className="reveal mb-10">
            <p className="font-tertiary uppercase tracking-[4px] text-[10px] text-gray-400 mb-5 text-center">
              Recent Story Posts
            </p>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
              {storyPosts.map((post, i) => {
                const src  = post.image_file_url || post.image_url;
                const href = post.link || (links.instagram_url !== '#' ? links.instagram_url : undefined);
                return (
                  <a
                    key={post.id}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className={`reveal stagger-${(i % 5) + 1} relative flex-shrink-0 w-28 h-44 sm:w-32 sm:h-52
                      overflow-hidden rounded-xl group block ring-2 ring-accent/30 hover:ring-accent transition-all duration-300`}
                  >
                    {src ? (
                      <img
                        src={src}
                        alt={post.caption || post.hashtag || 'Story'}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                        <FaPlay className="text-gray-300 text-2xl" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent
                      opacity-0 group-hover:opacity-100 transition-opacity duration-300
                      flex flex-col items-center justify-end p-2.5">
                      {post.hashtag && (
                        <p className="text-white text-[10px] font-tertiary text-center leading-tight">{post.hashtag}</p>
                      )}
                      {post.caption && (
                        <p className="text-white/80 text-[9px] font-tertiary text-center mt-0.5 leading-tight line-clamp-2">{post.caption}</p>
                      )}
                    </div>
                    <div className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full
                      bg-gradient-to-br from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]
                      flex items-center justify-center">
                      <FaInstagram className="text-white text-[9px]" />
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Social media buttons ─────────────────────────────────────── */}
        {socials.length > 0 && (
          <div className="reveal">
            <p className="text-center font-tertiary uppercase tracking-[4px] text-[10px] text-gray-400 mb-5">
              Connect With Us
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {socials.map(({ key, icon: Icon, label, url, color, bg }) => (
                <a
                  key={key}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className={`group flex items-center gap-2.5 px-5 py-3 border border-gray-200 text-gray-500
                    ${color} hover:text-white hover:border-transparent
                    transition-all duration-300 font-tertiary uppercase tracking-[2px] text-[11px]`}
                >
                  <span className={`w-6 h-6 rounded-full ${bg} flex items-center justify-center
                    group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className="text-white text-[11px]" />
                  </span>
                  {label}
                  <FaExternalLinkAlt className="text-[8px] opacity-40 group-hover:opacity-100 transition-opacity" />
                </a>
              ))}
            </div>
          </div>
        )}

      </div>
    </section>
  );
}
