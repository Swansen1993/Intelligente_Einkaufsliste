const { spawnSync } = require('node:child_process');
const {
  existsSync,
  mkdtempSync,
  renameSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} = require('node:fs');
const path = require('node:path');

const backendRoot = path.resolve(__dirname, '..');
const buildName = path.basename(
  mkdtempSync(path.join(backendRoot, '.build-staging-')),
);
const stagingDirectory = path.join(backendRoot, buildName);
const stagingConfig = path.join(
  backendRoot,
  `.tsconfig-build-staging-${buildName.slice('.build-staging-'.length)}.json`,
);
const distDirectory = path.join(backendRoot, 'dist');
const backupDirectory = path.join(
  backendRoot,
  `.dist-backup-${buildName.slice('.build-staging-'.length)}`,
);
const nestCli = path.join(
  backendRoot,
  'node_modules',
  '@nestjs',
  'cli',
  'bin',
  'nest.js',
);

try {
  writeFileSync(
    stagingConfig,
    JSON.stringify({
      extends: './tsconfig.build.json',
      compilerOptions: {
        outDir: stagingDirectory,
        incremental: false,
      },
    }),
  );

  const build = spawnSync(
    process.execPath,
    [nestCli, 'build', '--path', path.basename(stagingConfig)],
    { cwd: backendRoot, stdio: 'inherit' },
  );

  if (build.error) {
    throw build.error;
  }
  if (build.status !== 0) {
    throw new Error(
      `Nest build exited with ${build.status ?? `signal ${build.signal}`}.`,
    );
  }
  if (!existsSync(path.join(stagingDirectory, 'main.js'))) {
    throw new Error('Nest build completed without producing main.js.');
  }

  const hadPreviousBuild = existsSync(distDirectory);
  if (hadPreviousBuild) {
    renameSync(distDirectory, backupDirectory);
  }

  try {
    renameSync(stagingDirectory, distDirectory);
  } catch (publishError) {
    if (hadPreviousBuild) {
      try {
        renameSync(backupDirectory, distDirectory);
      } catch (restoreError) {
        throw new AggregateError(
          [publishError, restoreError],
          `Could not publish the build; the previous version remains at ${backupDirectory}.`,
        );
      }
    }
    throw publishError;
  }

  if (hadPreviousBuild) {
    try {
      rmSync(backupDirectory, { recursive: true });
    } catch (cleanupError) {
      console.warn(
        `The new build is active, but the previous build backup remains at ${backupDirectory}.`,
        cleanupError,
      );
    }
  }

  console.log('Backend build completed and published.');
} catch (error) {
  console.error(
    'Backend build failed; the previous build was not replaced.',
    error,
  );
  process.exitCode = 1;
} finally {
  try {
    rmSync(stagingDirectory, { recursive: true, force: true });
    if (existsSync(stagingConfig)) {
      unlinkSync(stagingConfig);
    }
  } catch (cleanupError) {
    console.error('Could not clean up temporary build files.', cleanupError);
    process.exitCode = 1;
  }
}
