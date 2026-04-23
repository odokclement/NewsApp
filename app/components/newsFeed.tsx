'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo, memo } from 'react';
import Image from 'next/image';
import { Search, Loader, Calendar, ExternalLink, Bookmark, ArrowLeft } from 'lucide-react';

interface Article {
  id: string;
  title: string;
  description: string;
  source: string;
  category: string;
  publishedAt: string;
  url: string;
  imageUrl?: string;
}

interface NewsAPIResponse {
  status: string;
  totalResults: number;
  articles: NewsAPIArticle[];
}

interface NewsAPIArticle {
  source: {
    id: string | null;
    name: string;
  };
  author: string | null;
  title: string;
  description: string | null;
  url: string;
  urlToImage: string | null;
  publishedAt: string;
  content: string | null;
}

interface ArticleCardProps {
  article: Article;
  onView: (article: Article) => void;
  onToggleBookmark: (article: Article, e?: React.MouseEvent<HTMLButtonElement>) => void;
  isBookmarked: boolean;
  formatDate: (dateString: string) => string;
}

// Memoized Article Card Component for optimized rendering
const ArticleCard = memo<ArticleCardProps>(({ 
  article, 
  onView, 
  onToggleBookmark, 
  isBookmarked,
  formatDate 
}) => {
  const handleClick = useCallback(() => {
    onView(article);
  }, [article, onView]);

  const handleBookmark = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    onToggleBookmark(article, e);
  }, [article, onToggleBookmark]);

  return (
    <article
      onClick={handleClick}
      className="bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden border border-slate-200 hover:border-blue-300 cursor-pointer"
    >
      {/* Article Image */}
      {article.imageUrl && (
        <div className="w-full h-48 overflow-hidden relative">
          <Image 
            src={article.imageUrl} 
            alt={article.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            priority={false}
            loading="lazy"
          />
        </div>
      )}
      
      <div className="p-6">
        {/* Category Badge and Bookmark */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="inline-block px-3 py-1 text-xs font-semibold text-blue-700 bg-blue-100 rounded-full">
              {article.source}
            </span>
            <span className="text-slate-500 text-sm flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {formatDate(article.publishedAt)}
            </span>
          </div>
          <button
            onClick={handleBookmark}
            className={`p-2 rounded-full transition-all hover:scale-110 ${
              isBookmarked
                ? 'bg-blue-100 text-blue-600'
                : 'bg-slate-100 text-slate-400 hover:text-slate-600'
            }`}
          >
            <Bookmark 
              className="w-4 h-4" 
              fill={isBookmarked ? 'currentColor' : 'none'}
            />
          </button>
        </div>

        {/* Title */}
        <h2 className="text-xl font-bold text-slate-900 mb-2 hover:text-blue-600 transition-colors">
          {article.title}
        </h2>

        {/* Description */}
        <p className="text-slate-600 mb-4 leading-relaxed">
          {article.description}
        </p>

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <span className="text-sm font-medium text-slate-700">
            {article.source}
          </span>
          <span className="flex items-center gap-1 text-blue-600 font-medium text-sm">
            View Article
            <ExternalLink className="w-4 h-4" />
          </span>
        </div>
      </div>
    </article>
  );
});

ArticleCard.displayName = 'ArticleCard';

const NewsFeed: React.FC = () => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [initialLoading, setInitialLoading] = useState<boolean>(true);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [totalResults, setTotalResults] = useState<number>(0);
  const [bookmarks, setBookmarks] = useState<Article[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [showBookmarks, setShowBookmarks] = useState<boolean>(false);
  const observerTarget = useRef<HTMLDivElement | null>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  const API_KEY = process.env.NEXT_PUBLIC_NEWS_API_KEY || 'API_KEY';
  const ITEMS_PER_PAGE = 20;

  // Load bookmarks from localStorage
  useEffect(() => {
    const savedBookmarks = localStorage.getItem('newsBookmarks');
    if (savedBookmarks) {
      try {
        setBookmarks(JSON.parse(savedBookmarks));
      } catch (error) {
        console.error('Error parsing bookmarks:', error);
      }
    }
  }, []);

  // Update page title based on selected article
  useEffect(() => {
    if (selectedArticle) {
      document.title = `${selectedArticle.title} - News Feed`;
    } else if (showBookmarks) {
      document.title = 'Bookmarks - News Feed';
    } else {
      document.title = 'News Feed - Stay Updated';
    }
    
    return () => {
      document.title = 'News Feed - Stay Updated';
    };
  }, [selectedArticle, showBookmarks]);

  // Bookmark functions
  const toggleBookmark = useCallback((article: Article, e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.stopPropagation();
    const isBookmarked = bookmarks.some(b => b.url === article.url);
    let newBookmarks: Article[];
    
    if (isBookmarked) {
      newBookmarks = bookmarks.filter(b => b.url !== article.url);
    } else {
      newBookmarks = [...bookmarks, article];
    }
    
    setBookmarks(newBookmarks);
    localStorage.setItem('newsBookmarks', JSON.stringify(newBookmarks));
  }, [bookmarks]);

  const isBookmarkedCheck = useCallback((article: Article): boolean => {
    return bookmarks.some(b => b.url === article.url);
  }, [bookmarks]);

  // View individual article
  const viewArticle = useCallback((article: Article) => {
    setSelectedArticle(article);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const closeArticle = useCallback(() => {
    setSelectedArticle(null);
  }, []);

  // Memoized formatDate function
  const formatDate = useCallback((dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  }, []);

  // Fetch news from NewsAPI
  const fetchNews = async (pageNum: number, query: string = ''): Promise<{ articles: Article[]; totalResults: number }> => {
    try {
      const endpoint = query 
        ? `https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&page=${pageNum}&pageSize=${ITEMS_PER_PAGE}&apiKey=${API_KEY}`
        : `https://newsapi.org/v2/top-headlines?country=us&page=${pageNum}&pageSize=${ITEMS_PER_PAGE}&apiKey=${API_KEY}`;
      
      const response = await fetch(endpoint);
      const data: NewsAPIResponse = await response.json();
      
      if (data.status === 'ok') {
        return {
          articles: data.articles.map((article, index) => ({
            id: `${pageNum}-${index}`,
            title: article.title,
            description: article.description || 'No description available.',
            source: article.source.name,
            category: article.source.name,
            publishedAt: article.publishedAt,
            url: article.url,
            imageUrl: article.urlToImage || undefined
          })),
          totalResults: data.totalResults
        };
      }
      return { articles: [], totalResults: 0 };
    } catch (error) {
      console.error('Error fetching news:', error);
      return { articles: [], totalResults: 0 };
    }
  };

  // Initial load
  useEffect(() => {
    const loadInitialNews = async () => {
      setInitialLoading(true);
      const { articles: newArticles, totalResults: total } = await fetchNews(1);
      setArticles(newArticles);
      setTotalResults(total);
      setHasMore(newArticles.length < total);
      setInitialLoading(false);
    };
    
    loadInitialNews();
  }, []);

  // Handle search with debouncing
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(async () => {
      if (searchTerm.trim()) {
        setInitialLoading(true);
        setArticles([]);
        setPage(1);
        const { articles: newArticles, totalResults: total } = await fetchNews(1, searchTerm);
        setArticles(newArticles);
        setTotalResults(total);
        setHasMore(newArticles.length < total);
        setInitialLoading(false);
      } else {
        setInitialLoading(true);
        setArticles([]);
        setPage(1);
        const { articles: newArticles, totalResults: total } = await fetchNews(1);
        setArticles(newArticles);
        setTotalResults(total);
        setHasMore(newArticles.length < total);
        setInitialLoading(false);
      }
    }, 500);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchTerm]);

  // Load more articles
  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;

    setLoading(true);
    const nextPage = page + 1;
    const { articles: newArticles } = await fetchNews(nextPage, searchTerm);
    
    if (newArticles.length === 0) {
      setHasMore(false);
    } else {
      setArticles(prev => [...prev, ...newArticles]);
      setPage(nextPage);
      setHasMore(articles.length + newArticles.length < totalResults);
    }
    setLoading(false);
  }, [loading, hasMore, page, searchTerm, articles.length, totalResults]);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [hasMore, loading, loadMore]);

  // Memoize displayed articles list
  const displayedArticles = useMemo(() => {
    return showBookmarks ? bookmarks : articles;
  }, [showBookmarks, bookmarks, articles]);

  // Individual Article View Component
  if (selectedArticle) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="max-w-4xl mx-auto px-4 py-8">
          {/* Back Button */}
          <button
            onClick={closeArticle}
            className="flex items-center gap-2 text-slate-700 hover:text-slate-900 mb-6 font-medium transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to feed
          </button>

          {/* Article Content */}
          <article className="bg-white rounded-xl shadow-lg overflow-hidden">
            {/* Article Image */}
            {selectedArticle.imageUrl && (
              <div className="w-full h-96 overflow-hidden relative">
                <Image 
                  src={selectedArticle.imageUrl} 
                  alt={selectedArticle.title}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 1200px"
                  className="object-cover"
                  priority
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
            )}

            <div className="p-8">
              {/* Meta Info */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <span className="inline-block px-3 py-1 text-xs font-semibold text-blue-700 bg-blue-100 rounded-full">
                    {selectedArticle.source}
                  </span>
                  <span className="text-slate-500 text-sm flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {formatDate(selectedArticle.publishedAt)}
                  </span>
                </div>
                <button
                  onClick={(e) => toggleBookmark(selectedArticle, e)}
                  className={`p-2 rounded-full transition-all ${
                    isBookmarkedCheck(selectedArticle)
                      ? 'bg-blue-100 text-blue-600'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Bookmark 
                    className="w-5 h-5" 
                    fill={isBookmarkedCheck(selectedArticle) ? 'currentColor' : 'none'}
                  />
                </button>
              </div>

              {/* Title */}
              <h1 className="text-4xl font-bold text-slate-900 mb-6 leading-tight">
                {selectedArticle.title}
              </h1>

              {/* Description */}
              <p className="text-xl text-slate-700 mb-8 leading-relaxed">
                {selectedArticle.description}
              </p>

              {/* Read Full Article Button */}
              <a
                href={selectedArticle.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-medium transition-colors"
              >
                Read Full Article
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </article>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">News Feed</h1>
          <p className="text-slate-600">Stay updated with the latest headlines</p>
          
          {/* Tabs */}
          <div className="flex gap-4 mt-6">
            <button
              onClick={() => setShowBookmarks(false)}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                !showBookmarks
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              All News
            </button>
            <button
              onClick={() => setShowBookmarks(true)}
              className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 ${
                showBookmarks
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Bookmark className="w-4 h-4" />
              Bookmarks ({bookmarks.length})
            </button>
          </div>
        </div>

        {/* Search Bar */}
        {!showBookmarks && (
          <div className="mb-8 relative">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search news by title, description, or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-4 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:outline-none transition-colors bg-white shadow-sm text-slate-700"
              />
            </div>
          </div>
        )}

        {/* Results count */}
        {!showBookmarks && searchTerm && !initialLoading && (
          <div className="mb-4 text-slate-600">
            Found {totalResults} article{totalResults !== 1 ? 's' : ''}
          </div>
        )}

        {/* Bookmarks empty state */}
        {showBookmarks && bookmarks.length === 0 && (
          <div className="text-center py-20 bg-white rounded-xl shadow-sm">
            <Bookmark className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 text-lg">No bookmarks yet</p>
            <p className="text-slate-400 text-sm mt-2">Click the bookmark icon on articles to save them</p>
          </div>
        )}

        {/* Initial Loading */}
        {!showBookmarks && initialLoading ? (
          <div className="flex justify-center py-20">
            <div className="text-center">
              <Loader className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
              <p className="text-slate-600">Loading news...</p>
            </div>
          </div>
        ) : (
          <>
            {/* News Articles */}
            <div className="space-y-4">
              {displayedArticles.length === 0 && !showBookmarks ? (
                <div className="text-center py-12 bg-white rounded-xl shadow-sm">
                  <p className="text-slate-500 text-lg">No articles found matching your search.</p>
                </div>
              ) : (
                displayedArticles.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    onView={viewArticle}
                    onToggleBookmark={toggleBookmark}
                    isBookmarked={isBookmarkedCheck(article)}
                    formatDate={formatDate}
                  />
                ))
              )}
            </div>

            {/* Loading indicator */}
            {!showBookmarks && loading && (
              <div className="flex justify-center py-8">
                <Loader className="w-8 h-8 text-blue-600 animate-spin" />
              </div>
            )}

            {/* Intersection observer target */}
            {!showBookmarks && hasMore && articles.length > 0 && (
              <div ref={observerTarget} className="h-10" />
            )}

            {/* End of results */}
            {!showBookmarks && !hasMore && articles.length > 0 && (
              <div className="text-center py-8 text-slate-500">
                You've reached the end of the news feed
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default NewsFeed;