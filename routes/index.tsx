/**
 * Home page route
 */

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-900">AI文章生成系统</h1>
            <a
              href="/admin"
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition-colors"
            >
              进入管理后台
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="text-center">
          <h2 className="text-4xl font-extrabold text-gray-900 mb-4">
            智能文章生成与管理平台
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            基于先进的AI技术，为您提供高质量的内容生成解决方案
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12">
            <div className="bg-white p-6 rounded-lg shadow-md">
              <div className="text-blue-600 text-3xl mb-4">🤖</div>
              <h3 className="text-lg font-semibold mb-2">AI智能生成</h3>
              <p className="text-gray-600">
                支持DeepSeek和GLM-4.6等多种AI模型，智能生成高质量文章内容
              </p>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md">
              <div className="text-green-600 text-3xl mb-4">📝</div>
              <h3 className="text-lg font-semibold mb-2">版本管理</h3>
              <p className="text-gray-600">
                完整的版本历史记录，支持版本比较和回滚，确保内容质量
              </p>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md">
              <div className="text-purple-600 text-3xl mb-4">🚀</div>
              <h3 className="text-lg font-semibold mb-2">一键发布</h3>
              <p className="text-gray-600">
                集成发布功能，支持一键发布到多个平台，提高工作效率
              </p>
            </div>
          </div>

          <div className="mt-12">
            <a
              href="/admin"
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg text-lg transition-colors"
            >
              立即开始使用
            </a>
          </div>
        </div>
      </main>

      <footer className="bg-gray-800 text-white py-8 mt-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p>&copy; 2025 AI文章生成系统. 基于Deno构建.</p>
        </div>
      </footer>
    </div>
  );
}