// GitHub project sites serve the web app under the repository name.
module.exports = ({ config }) => {
  if (process.env.GAMEPAL_PAGES !== '1') return config;
  return { ...config, experiments: { ...config.experiments, baseUrl: '/Gamepal' } };
};
