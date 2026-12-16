// Centralized DB config helper
// Security rule: never hardcode passwords/hosts in code. Use environment variables only.
//
// Supported env:
// - DATABASE_URL or MYSQL_URL (optional): mysql://user:pass@host:port/dbname
// - MYSQL_HOST / MYSQLHOST
// - MYSQL_PORT / MYSQLPORT (optional, defaults to 3306)
// - MYSQL_USERNAME / MYSQLUSER / MYSQL_USER
// - MYSQL_ROOT_PASSWORD / MYSQL_PASSWORD / MYSQLPASSWORD
// - MYSQL_DATABASE / MYSQLDATABASE

function envFirst(...names) {
  for (const name of names) {
    const v = process.env[name];
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      return String(v);
    }
  }
  return undefined;
}

function requireEnv(...names) {
  const v = envFirst(...names);
  if (v === undefined) {
    throw new Error(`Missing required environment variable: ${names.join(' or ')}`);
  }
  // 檢查是否包含未展開的變數語法（例如 ${VAR}）
  if (v.startsWith('${') && v.endsWith('}')) {
    throw new Error(
      `Environment variable ${names[0]} appears to contain unexpanded variable syntax (e.g., \${VAR}). Please check your platform environment variable configuration.`
    );
  }
  return v;
}

function parseMysqlUrl(dbUrl) {
  if (dbUrl.startsWith('${') && dbUrl.endsWith('}')) {
    throw new Error(
      'DATABASE_URL/MYSQL_URL appears to contain unexpanded variable syntax (e.g., ${VAR}). Please check your platform environment variable configuration.'
    );
  }

  // 使用正則表達式手動解析 URL，避免 new URL() 對 URL 編碼密碼的處理問題
  const mysqlUrlRegex = /^mysql:\/\/([^:]+):([^@]+)@([^:\/]+):?(\d+)?\/(.+)$/;
  const match = dbUrl.match(mysqlUrlRegex);

  if (!match) {
    let url;
    try {
      url = new URL(dbUrl);
      if (url.protocol !== 'mysql:') {
        throw new Error('DATABASE_URL/MYSQL_URL must start with mysql://');
      }
      const user = decodeURIComponent(url.username || '');
      const password = decodeURIComponent(url.password || '');
      const host = url.hostname;
      const port = url.port ? Number(url.port) : 3306;
      const database = (url.pathname || '').replace(/^\//, '');

      if (!host || !user || !password || !database) {
        throw new Error('DATABASE_URL/MYSQL_URL missing required parts (host/user/password/database)');
      }

      return { host, user, password, database, port, charset: 'utf8mb4' };
    } catch (err) {
      throw new Error(
        `DATABASE_URL/MYSQL_URL format error: ${err.message}. Please ensure the URL is properly formatted (e.g., mysql://user:password@host:port/database). If your password contains special characters like !, @, #, :, /, you may need to URL-encode them.`
      );
    }
  }

  const user = decodeURIComponent(match[1]);
  const password = decodeURIComponent(match[2]);
  const host = match[3];
  const port = match[4] ? Number(match[4]) : 3306;
  const database = decodeURIComponent(match[5]);

  if (!host || !user || !password || !database) {
    console.error('DATABASE_URL/MYSQL_URL 解析失敗: 缺少必要欄位 (host/user/password/database)');
    throw new Error('DATABASE_URL/MYSQL_URL missing required parts. Please check your connection string format.');
  }

  return { host, user, password, database, port, charset: 'utf8mb4' };
}

function getDbConfig() {
  // Prefer a full connection URL if provided (Zeabur / Railway / common PaaS)
  const dbUrl = envFirst('DATABASE_URL', 'MYSQL_URL', 'MYSQL_PUBLIC_URL');
  if (dbUrl) {
    return parseMysqlUrl(dbUrl);
  }

  const host = requireEnv('MYSQL_HOST', 'MYSQLHOST');
  const user = requireEnv('MYSQL_USERNAME', 'MYSQLUSER', 'MYSQL_USER');
  const database = requireEnv('MYSQL_DATABASE', 'MYSQLDATABASE');
  const password = envFirst('MYSQL_ROOT_PASSWORD', 'MYSQL_PASSWORD', 'MYSQLPASSWORD');
  if (!password || String(password).trim() === '') {
    throw new Error('Missing required environment variable: MYSQL_ROOT_PASSWORD / MYSQL_PASSWORD / MYSQLPASSWORD');
  }
  const passwordStr = String(password);
  if (passwordStr.startsWith('${') && passwordStr.endsWith('}')) {
    throw new Error(
      'MySQL password appears to contain unexpanded variable syntax (e.g., ${PASSWORD}). Please check your platform environment variable configuration.'
    );
  }

  const portRaw = envFirst('MYSQL_PORT', 'MYSQLPORT');
  const port = portRaw ? Number(portRaw) : 3306;
  if (Number.isNaN(port) || port <= 0) {
    throw new Error('MYSQL_PORT/MYSQLPORT must be a valid number');
  }

  return { host, user, password: passwordStr, database, port, charset: 'utf8mb4' };
}

module.exports = { getDbConfig };
