import React from 'react';
import { Link } from 'react-router-dom';
import { Home, Search, Compass, AlertTriangle } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full text-center space-y-6">
        <div className="relative mx-auto w-24 h-24 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center shadow-inner">
          <Compass className="w-12 h-12 animate-pulse text-blue-600" />
          <div className="absolute -top-1 -right-1 bg-amber-500 text-white rounded-full p-1">
            <AlertTriangle className="w-4 h-4" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-6xl font-black text-gray-900 tracking-tight">404</h1>
          <h2 className="text-xl font-bold text-gray-800">Không tìm thấy trang yêu cầu</h2>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            Địa chỉ bạn đang truy cập có thể đã bị thay đổi, bị xóa hoặc tạm thời không khả dụng trên hệ thống BDS Smart.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="w-full sm:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition shadow-md flex items-center justify-center space-x-2"
          >
            <Home className="w-4 h-4" />
            <span>Về Trang chủ</span>
          </Link>
          <Link
            to="/search"
            className="w-full sm:w-auto px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition flex items-center justify-center space-x-2"
          >
            <Search className="w-4 h-4" />
            <span>Tìm kiếm Bất động sản</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
