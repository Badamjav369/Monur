// 1) Фонтыг render-blocking биш байдлаар холбоно. 2) Хуудас зурагдахаас өмнө хадгалсан theme/хэлийг тавьж, гэрэл/харанхуй солигдож анивчихаас сэргийлнэ.
try {
  var t = localStorage.getItem('monur-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = t;
  var l = localStorage.getItem('monur-lang');
  if (l) document.documentElement.lang = l;
  if (location.hash.indexOf('#/') === 0) history.replaceState(null, '', location.hash.slice(1));
} catch (e) {}

(function () {
  var link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap';
  document.head.appendChild(link);
})();
