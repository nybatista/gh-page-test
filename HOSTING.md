# Hosting a SpyneJS Application

SpyneJS applications are single-page applications (SPAs) and can be deployed on any modern hosting platform that supports basic rewrite rules.

No framework-specific server, middleware, or runtime is required.

## Two Builds

`npm run build` writes the application into `dist/`: one `index.html`, which draws every page in the browser.

`npm run build:static` writes the same application, and beside it one HTML file for each page, holding that page's own title, description and text. A search engine, a link preview or an agent that does not run JavaScript then reads each page as its own. A visitor's browser still runs the application as before.

Deploy the output of `build:static` for any site that should be found by search or shared as links. It is the same `dist/` folder with more files in it.

## Required Routing Behavior

Correct routing configuration is the only requirement for hosting a SpyneJS application. There are three rules, applied in this order.

### 1. Static Assets

Requests for static resources must return the actual file and must not be rewritten.

Static assets are served from:

`/assets/*`

Examples:

- `/assets/main.js`
- `/assets/styles.css`
- `/assets/images/logo.png`

The files the static build writes at the root are served the same way: `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt`, `/404.html`, and each page's Markdown, such as `/about.md`.

### 2. A Page's Own File

When the static build has written a file for the requested page, return that file.

The file for a page is `index.html` inside a folder named for the page's address:

- `/` returns `/index.html`
- `/about` returns `/about/index.html`
- `/products/123` returns `/products/123/index.html`

The address has no closing slash. `/about` is the page's address, and the one written in its canonical tag and in the sitemap. If the platform adds a slash (`/about/`), have it answer with the same file and leave the address in the page as it is.

The build can name a page's file in a second way. With `site.pageFiles` set to `"flat"` in `src/static/data/app.model.json`, the file for a page is named for the page itself:

- `/` returns `/index.html`
- `/about` returns `/about.html`
- `/products/123` returns `/products/123.html`

Left out, `site.pageFiles` is `"folders"`, the layout above. Some platforms answer `/about` with a redirect to `/about/` when the page is a folder, and serve a file named `about.html` at `/about` as it is. On such a platform, use `"flat"`. The addresses, the canonical tags, the sitemap and the Markdown files are the same in both. The build's report says which layout it wrote.

### 3. Every Other Application Route

All other requests to application paths must return:

`/index.html`

This allows the SpyneJS runtime to manage routing and application state internally, and to show its own not-found page for an address that is no page.

Where the platform lets the status be set, an address that has no file of its own should answer with status 404 while still returning `/index.html`, so that a search engine does not record a page that does not exist.

The static build also writes `/404.html` for this. It is the application's file with the text of the application's own not-found page and no canonical address; after a static build, `/index.html` holds the home page's text. The application draws its not-found page when `add404s` is `true` under `ROUTE` in `src/index.js`, as it is here; with it off, `/404.html` has no text. Both start the application, which shows its not-found page. A platform that looks for a file named `404.html` answers an address that has no file with it, and with status 404, with nothing to configure. Where the platform is told which file to return, name `/404.html` when the static build is deployed.

Without the static build, rule 2 never applies, and every application route returns `/index.html`.

## Universal Deployment Prompt

Use the following prompt when configuring hosting, working with DevOps teams, or using AI-assisted deployment tools:

> This application is a single-page application with a static file for each page.
>
> Requests to `/assets/*` and to any path with a file extension must return the corresponding file directly and must not be rewritten.
>
> A request for an application route such as `/about` must return the file `/about/index.html` when that file exists.
>
> Every other application route must return `/404.html` when that file exists and `/index.html` when it does not, with status 404 where the platform can set it.
>
> Addresses have no closing slash. Do not redirect `/about` to `/about/`.
>
> No server-side code or additional routing logic is required.

This configuration works for all established hosting platforms, including static hosts, CDNs, and traditional web servers.

## Before Deploying the Static Build

- Set the site's public address in `src/static/data/app.model.json`, as `site.url` (`https://example.com`). The build stops without it, because the canonical addresses and the sitemap are written from it.
- Set the picture a shared link shows, as `site.image`: an address, or a path under the site. It starts as the template's placeholder, a plain picture; replace it with the site's own.
- If your host redirects `/about` to `/about/`, set `site.pageFiles` to `"flat"` (see [A Page's Own File](#2-a-pages-own-file)). Any value other than `"folders"` or `"flat"` stops the build.
- If the site has the contact form, set `site.formUrl` to the address the form sends to. A static host hands out files and cannot receive a form, so this is the address of a service of your own. When a page draws the form and `site.formUrl` is empty or names localhost, the build's report says so; the build still finishes.
- The form posts from the site to that other address, so the service has to allow the site's origin (CORS); the README's "The contact form" has the details.
- `site.url` is the root of a host, such as `https://example.com`. The application is served from the root: with an address that has a path (`https://example.com/site`) the build stops.
- Run `npm run build:static`.
- Look at it first: `npm run preview:static` serves `dist/` at `http://127.0.0.1:4173` by the three rules above (another port: `npm run preview:static -- 4321`). A general file server may follow other rules, such as redirecting `/about` to `/about/`, and then it is no test of the build.
- Deploy `dist/`.
- Build and deploy again whenever the content changes. The pages' files are written at build time and do not follow a later edit on their own.

The build prints a report and saves it as `static-report.json` at the project's root, outside `dist/`: for each page, what was written and what could not be. A page that depends on what only a browser has is reported as incomplete; `npm run build:static:full` draws those pages in a browser already on the machine. It is optional, and installs nothing by itself.

## Host Recipes

A recipe is listed here once an application made by spyne-cli has been deployed with it and its pages fetched without JavaScript. Each one applies the three rules above on one host.

### AWS: S3 with CloudFront

Steps 1 to 5 were verified 2026-12-20 with an application made by spyne-cli 0.12.1 (Material Design 3), on a distribution's own cloudfront.net address. Steps 6 and 7 were verified again 2026-12-30 on the same bucket and distribution, with this template as it is. A custom domain and its certificate were not part of either test.

What was fetched without JavaScript: `/` and `/about` returned their own files with status 200, and `/about/` returned the same file as `/about`. `/about.md`, `/sitemap.xml`, `/llms.txt` and `/robots.txt` returned as files. `/nope` returned `/index.html` with status 404.

The parts:

- A private S3 bucket, with Block Public Access on. The distribution reads it through an origin access control; nothing reads it directly.
- A CloudFront function on viewer request, which asks the bucket for a page's own file.
- A CloudFront distribution, with one custom error response for an address that has no file.

Before step 1 you need the AWS CLI, signed in to your account with permission to create a bucket, a CloudFront function, an origin access control and a distribution, and to put a bucket policy. Steps 1 to 5 are done once. Each prints a value that a later step asks for; the step says which to keep.

These steps end with the site at the distribution's own `cloudfront.net` address: none of them attaches a domain of your own, which also takes a certificate, an alternate domain name on the distribution and a DNS record. The order matters when the site has no domain of its own. Its address is then the distribution's, which exists only after step 4. So: create everything (steps 1 to 5), set `site.url` to that address, build, and deploy (step 6).

The recipe serves the default layout of page files, `"folders"`: the function in step 2 asks the bucket for `<page>/index.html`. Leave `site.pageFiles` out.

#### 1. Create the bucket, and keep it private

```bash
aws s3api create-bucket --bucket <bucket> --region us-east-1
aws s3api put-public-access-block --bucket <bucket> --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
```

A new bucket has Block Public Access on; the second command says so outright. Leave it on. In a region other than `us-east-1`, add `--create-bucket-configuration LocationConstraint=<region>` to the first.

#### 2. Create and publish the function

Save this as `pages.js`:

```javascript
// Viewer request, runtime cloudfront-js-2.0.
function handler(event) {
  var request = event.request;
  var uri = request.uri;

  // The root is the distribution's default root object.
  if (uri === '/') return request;

  // A file, by its extension: /assets/main.js, /sitemap.xml, /about.md.
  if (/\.\w+$/.test(uri)) return request;

  // A page: /about and /about/ both ask for /about/index.html.
  request.uri = uri.replace(/\/+$/, '') + '/index.html';
  return request;
}
```

```bash
aws cloudfront create-function --name <name> --function-config "Comment=page files,Runtime=cloudfront-js-2.0" --function-code fileb://pages.js --query ETag --output text
aws cloudfront publish-function --name <name> --if-match <the ETag the first command printed> --query FunctionSummary.FunctionMetadata.FunctionARN --output text
```

The first command prints the function's ETag, which the second asks for. The second prints the function's ARN. Keep it for step 4.

#### 3. Create an origin access control for the bucket

```bash
aws cloudfront create-origin-access-control --origin-access-control-config Name=<bucket>,SigningProtocol=sigv4,SigningBehavior=always,OriginAccessControlOriginType=s3 --query OriginAccessControl.Id --output text
```

It prints the access control's Id. Keep it for step 4.

#### 4. Create the distribution

Save this as `dist-config.json`, with the bucket's name and region, the Id from step 3 and the function's ARN from step 2:

```json
{
  "CallerReference": "<bucket>",
  "Comment": "<a note of your own>",
  "Enabled": true,
  "DefaultRootObject": "index.html",
  "PriceClass": "PriceClass_100",
  "Origins": {
    "Quantity": 1,
    "Items": [
      {
        "Id": "s3",
        "DomainName": "<bucket>.s3.<region>.amazonaws.com",
        "OriginAccessControlId": "<access control Id>",
        "S3OriginConfig": { "OriginAccessIdentity": "" }
      }
    ]
  },
  "DefaultCacheBehavior": {
    "TargetOriginId": "s3",
    "ViewerProtocolPolicy": "redirect-to-https",
    "Compress": true,
    "CachePolicyId": "658327ea-f89d-4fab-a63d-7e88639e58f6",
    "AllowedMethods": { "Quantity": 2, "Items": ["GET", "HEAD"] },
    "FunctionAssociations": {
      "Quantity": 1,
      "Items": [
        { "EventType": "viewer-request", "FunctionARN": "<function ARN>" }
      ]
    }
  },
  "CustomErrorResponses": {
    "Quantity": 1,
    "Items": [
      {
        "ErrorCode": 403,
        "ResponsePagePath": "/index.html",
        "ResponseCode": "404",
        "ErrorCachingMinTTL": 10
      }
    ]
  }
}
```

```bash
aws cloudfront create-distribution --distribution-config file://dist-config.json --query 'Distribution.{id:Id,domain:DomainName,arn:ARN}' --output json
```

It prints the distribution's id, domain and ARN. Keep all three: the ARN for step 5, the id for step 6, and the domain (`https://<domain>`) as the site's address when it has no domain of its own.

What the file says:

- The origin is `<bucket>.s3.<region>.amazonaws.com`, the bucket's REST address and not its website address, read through the origin access control from step 3.
- The default root object is `index.html`.
- The default behavior redirects HTTP to HTTPS and runs the function from step 2 on viewer request.
- The cache policy, `658327ea-f89d-4fab-a63d-7e88639e58f6`, is CachingOptimized, one of the cache policies AWS manages. That id is the same in every account.
- One custom error response: error code 403 is answered with the page `/index.html` and response code 404.

The bucket answers 403 for a file that is not there, because the distribution may read objects and may not list them. The error response turns that into `/index.html` with status 404, which is rule 3. This is the setting the recipe was verified with: for an address that is no page, a visitor's browser gets the application, which shows its not-found page, and a reader that runs no JavaScript gets the home page's text with status 404. `/404.html` is the file rule 3 names for this; a distribution that names it in ResponsePagePath has not been tested here.

#### 5. Let the distribution read the bucket

Save this as `policy.json`, with the bucket's name and the distribution's ARN from step 4:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": {"Service": "cloudfront.amazonaws.com"},
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::<bucket>/*",
    "Condition": {"StringEquals": {"AWS:SourceArn": "<distribution ARN>"}}
  }]
}
```

```bash
aws s3api put-bucket-policy --bucket <bucket> --policy file://policy.json
```

#### 6. Deploy

Set `site.url` to the site's public address: your own domain, or `https://<domain>` with the domain step 4 printed. Then:

```bash
npm run build:static
aws s3 sync dist/ s3://<bucket>/ --delete --cache-control no-cache
aws cloudfront create-invalidation --distribution-id <distribution id> --paths "/*"
```

Or as one line, which stops at the first step that fails:

```bash
npm run build:static && aws s3 sync dist/ s3://<bucket>/ --delete --cache-control no-cache && aws cloudfront create-invalidation --distribution-id <distribution id> --paths "/*"
```

Every object is sent with `Cache-Control: no-cache`, which tells a browser and CloudFront to ask whether a file has changed before using a copy they hold. The pages keep their names from one deployment to the next, so without it a visitor could be shown the page as it was. The files under `/assets/` get the header too, though their names change when their content does.

Check the result without JavaScript:

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://<domain>/about
curl -s https://<domain>/about | grep -o '<title>[^<]*</title>'
curl -s -o /dev/null -w '%{http_code}\n' https://<domain>/this-is-no-page
```

The first prints 200, the second the About page's own title, the third 404. A new distribution takes some minutes before it answers.

Run step 6 again whenever the content changes.

#### 7. Optional: a profile that can only deploy

Steps 1 to 5 need an administrator's permissions, once. Step 6 needs three: to list the bucket, to write and delete its objects, and to invalidate the distribution. This policy gives those and nothing else; attach it to a user or a role kept for deploying, and add `--profile <that profile>` to the two `aws` commands of step 6.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::<bucket>"
    },
    {
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:DeleteObject"],
      "Resource": "arn:aws:s3:::<bucket>/*"
    },
    {
      "Effect": "Allow",
      "Action": "cloudfront:CreateInvalidation",
      "Resource": "arn:aws:cloudfront::<account id>:distribution/<distribution id>"
    }
  ]
}
```

The policy is written from what the two commands of step 6 ask for. Step 6 was verified with it on 2026-12-30: a profile with this policy and no other built, uploaded and invalidated, and was refused when it listed all buckets or read an object. If the bucket is encrypted with a KMS key of your own, the profile also needs to use that key.

## Apache: the apache-htaccess File

The file `apache-htaccess` at the project's root is an `.htaccess` for an Apache server. It is not a verified recipe: no application has been deployed to an Apache host with it. What follows is what the file says and what it did on a local Apache 2.4 server.

A build does not copy it by default. To have it written into `dist/` as `.htaccess`, set `buildType` to `apache` for the build:

```bash
buildType=apache npm run build:static
```

The server has to allow `.htaccess` files for the folder (`AllowOverride`) and have `mod_rewrite` on; `mod_headers` is used when it is there.

What it does:

- Turns `DirectorySlash` off, so `/about` is not redirected to `/about/`.
- Answers `/about` and `/about/` with `about/index.html`, when the static build wrote one.
- Answers every other address that is no file and no folder with `index.html`.
- Redirects to https when a proxy in front says, in `X-Forwarded-Proto`, that the request came by http.
- Adds the header `Access-Control-Allow-Origin: *` to every response, which lets a page on any other site read this site's files. Take that block out if the site should not allow it.

Its limits, as seen on the local server:

- An address that has no file is answered with `index.html` and status 200, not 404, and so is a missing file under `/assets/`.
- It serves the `"folders"` layout only. With `site.pageFiles` set to `"flat"` it does not find a page's file.
- The type sent for a `.md` file is the server's to set; the local server sent none.

## Embedding SpyneJS in Other Applications

SpyneJS can be embedded inside existing systems such as CMSs, portals, or enterprise shell applications.

When embedding:

- Prefer query-based routing over path-based routing
- Use URL parameters to drive application state and navigation
- Avoid intercepting or rewriting host application routes

SpyneJS provides a query route type specifically for this purpose.

This approach allows SpyneJS to operate as a contained application engine without interfering with the host application’s routing model.

## Summary

- Works on any modern hosting platform
- Requires only basic rewrite rules
- Every page can be read without JavaScript, from its own file
- Clean separation between application routes and static assets
- Safe to embed inside existing applications

SpyneJS is intentionally deployment-agnostic.
