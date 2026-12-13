<script lang="ts">
  type ModelSource = {
    name: string;
    category: string;
    description: string;
    url: string;
    formats: string;
    access: string;
  };

  const sources: ModelSource[] = [
    { name: 'Sketchfab', category: 'Game art & rendering', description: 'Community models, photogrammetry scans, characters and environments.', url: 'https://sketchfab.com/features/free-3d-models', formats: 'FBX · OBJ · GLB · USDZ', access: 'Free and paid models; licence varies per model.' },
    { name: 'CGTrader', category: 'Game art & rendering', description: 'Vehicles, city scenes, hard-surface models and visualisation assets.', url: 'https://www.cgtrader.com/free-3d-models', formats: 'MAX · OBJ · FBX · C4D · BLEND', access: 'Check seller terms and the individual asset licence.' },
    { name: 'Poly Haven', category: 'Game art & rendering', description: 'Photoreal props and environments with PBR materials.', url: 'https://polyhaven.com/models', formats: 'BLEND · FBX · GLTF', access: 'CC0 asset library.' },
    { name: 'Blend Swap', category: 'Game art & rendering', description: 'Blender scenes, procedural materials, rigs and authored assets.', url: 'https://blendswap.com/', formats: 'BLEND', access: 'Community licences vary.' },
    { name: 'TurboSquid', category: 'Game art & rendering', description: 'Vehicles, buildings, medical models and detailed props.', url: 'https://www.turbosquid.com/', formats: 'MAX · MA · BLEND · FBX · OBJ', access: 'Free and paid; free does not mean unrestricted.' },
    { name: 'Free3D', category: 'Game art & rendering', description: 'Characters, vehicles, architecture and general-purpose meshes.', url: 'https://free3d.com/', formats: 'BLEND · OBJ · 3DS · C4D · MAX · MA', access: 'Check each listing and its creator terms.' },
    { name: 'Open3DModel', category: 'Game art & rendering', description: 'Industrial, architectural and science-fiction models.', url: 'https://open3dmodel.com/', formats: 'MAX · OBJ · FBX · 3DS · C4D', access: 'Verify source, rights and download conditions.' },
    { name: 'Cadnav', category: 'Game art & rendering', description: 'High-detail vehicles, characters, animals and architecture.', url: 'https://www.cadnav.com/', formats: 'MAX · OBJ · 3DS · C4D', access: 'Verify individual rights and included files.' },
    { name: 'Fab', category: 'Game art & rendering', description: 'Game-ready environments, props, scanned surfaces and Unreal assets.', url: 'https://www.fab.com/', formats: 'FBX · GLB · UASSET (varies)', access: 'Free and paid; licence differs by listing.' },
    { name: 'Quaternius', category: 'Game art & rendering', description: 'Modular game packs, characters, props and environments.', url: 'https://quaternius.com/', formats: 'FBX · OBJ · BLEND · GLTF (varies)', access: 'Check the exact pack licence.' },
    { name: 'Kenney Assets', category: 'Game art & rendering', description: 'Game-ready props, modular kits, characters and environments.', url: 'https://kenney.nl/assets', formats: 'FBX · OBJ · GLTF · DAE (pack-dependent)', access: 'Kenney game assets are CC0.' },
    { name: 'Poly Pizza', category: 'Game art & rendering', description: 'Low-poly props, buildings and stylised scenes.', url: 'https://poly.pizza/', formats: 'GLB · OBJ · FBX (per model)', access: 'Licence varies by model.' },
    { name: 'Clara.io Library', category: 'Game art & rendering', description: 'Web-oriented models, furniture, vehicles and scenes.', url: 'https://clara.io/library', formats: 'OBJ · FBX · STL · Babylon.js · Three.js', access: 'Check current export and licence options.' },

    { name: 'BIMobject', category: 'Architecture & interiors', description: 'Manufacturer BIM objects for architecture and construction.', url: 'https://www.bimobject.com/', formats: 'RFA · RVT · DWG · MAX', access: 'Manufacturer terms; native BIM formats need conversion.' },
    { name: '3D Warehouse', category: 'Architecture & interiors', description: 'Buildings, interiors, urban layouts and SketchUp models.', url: 'https://3dwarehouse.sketchup.com/', formats: 'SKP · DAE · KMZ', access: 'Check model terms and export availability.' },
    { name: 'free3D.io', category: 'Architecture & interiors', description: 'Architectural elements, furniture and interior design assets.', url: 'https://free3d.io/', formats: 'GSM · OBJ · 3DS', access: 'Confirm the exact format and reuse terms.' },
    { name: 'Archive3D', category: 'Architecture & interiors', description: 'Architectural details, furniture, fixtures and décor.', url: 'https://archive3d.net/', formats: 'GSM · 3DS', access: 'Confirm availability and licence on each page.' },
    { name: 'Sweet Home 3D', category: 'Architecture & interiors', description: 'Interior furnishings, fixtures and home layout models.', url: 'https://www.sweethome3d.com/freeModels.jsp', formats: 'OBJ · DAE · 3DS', access: 'Check each model licence and texture package.' },

    { name: 'Printables', category: '3D printing', description: 'Functional prints, mechanical assemblies and printable models.', url: 'https://www.printables.com/tag/complex', formats: 'STL · 3MF · STEP', access: 'Creator-selected licences.' },
    { name: 'Thingiverse', category: '3D printing', description: 'Articulated models, puzzles, terrain and maker projects.', url: 'https://www.thingiverse.com/', formats: 'STL · OBJ', access: 'Check remix and commercial-use conditions.' },
    { name: 'MyMiniFactory', category: '3D printing', description: 'Print-tested miniatures, sculptures and tabletop scenery.', url: 'https://www.myminifactory.com/', formats: 'STL · OBJ', access: 'Free and paid; creator terms apply.' },
    { name: 'MakerWorld', category: '3D printing', description: 'Multi-colour printable models and configured print profiles.', url: 'https://makerworld.com/', formats: '3MF · STL', access: 'Review creator and profile-specific terms.' },
    { name: 'Cults3D', category: '3D printing', description: 'Sculptures, cosplay props, gadgets and mechanical designs.', url: 'https://cults3d.com/en/creations/selected/free', formats: 'STL · OBJ · 3MF', access: 'Free and paid; check individual licences.' },
    { name: 'Thangs', category: '3D printing', description: 'Geometric model search and versioned print assemblies.', url: 'https://thangs.com/', formats: 'STL · STEP · OBJ', access: 'Follow through to the original creator terms.' },
    { name: 'YouMagine', category: '3D printing', description: 'Open-source mechanical designs, robotics and functional prints.', url: 'https://www.youmagine.com/', formats: 'STL · STEP · SCAD', access: 'Check project licences and source files.' },
    { name: 'Pinshape', category: '3D printing', description: 'Jewellery, cosplay parts, mechanical models and gadgets.', url: 'https://pinshape.com/', formats: 'STL · OBJ', access: 'Free and paid; verify creator terms.' },

    { name: 'GrabCAD Library', category: 'Engineering & electronics', description: 'Engines, gearboxes, robotics, aerospace and mechanical assemblies.', url: 'https://grabcad.com/library/tag/complex', formats: 'STEP · IGES · SLDPRT · F3D · STL', access: 'Community uploads; do not assume redistribution rights.' },
    { name: 'TraceParts', category: 'Engineering & electronics', description: 'Manufacturer components, motors and machine parts.', url: 'https://www.traceparts.com/', formats: 'STEP · IGES · DWG · SLDPRT · IPT', access: 'Manufacturer terms and account conditions apply.' },
    { name: '3D ContentCentral', category: 'Engineering & electronics', description: 'Supplier components, certified assemblies and hardware.', url: 'https://www.3dcontentcentral.com/', formats: 'SLDPRT · STEP · IGES · SAT · DWG', access: 'Check supplier rights and export options.' },
    { name: '3Dfindit', category: 'Engineering & electronics', description: 'Visual and geometric search across manufacturer CAD parts.', url: 'https://www.3dfindit.com/', formats: 'STEP · IGES · JT · NX · Creo · SolidWorks', access: 'Manufacturer data; native formats need conversion.' },
    { name: 'McMaster-Carr', category: 'Engineering & electronics', description: 'Manufacturing-grade hardware and component CAD models.', url: 'https://www.mcmaster.com/', formats: 'STEP · IGES · SLDPRT · SAT', access: 'Follow site terms for catalogue files.' },
    { name: 'PARTcommunity', category: 'Engineering & electronics', description: 'Industrial machinery and manufacturer component catalogues.', url: 'https://b2b.partcommunity.com/', formats: 'STEP · IGES · SLDPRT · IPT · SAT', access: 'Manufacturer terms and registration may apply.' },
    { name: 'Ultra Librarian', category: 'Engineering & electronics', description: 'Electronic components, connectors and PCB models.', url: 'https://www.ultralibrarian.com/', formats: 'STEP · IGES · Altium · KiCad · Eagle', access: 'Check component vendor terms.' },
    { name: 'SnapMagic', category: 'Engineering & electronics', description: 'Electronic component 3D models, footprints and symbols.', url: 'https://www.snapeda.com/', formats: 'STEP · IGES · VRML', access: 'Check component-specific terms and source vendor.' },
    { name: 'MISUMI CAD Library', category: 'Engineering & electronics', description: 'Configurable factory automation parts and linear motion components.', url: 'https://us.misumi-ec.com/', formats: 'STEP · IGES · SLDPRT · DWG', access: 'Manufacturer catalogue and configuration terms apply.' },

    { name: 'Scan The World', category: 'Scans, museums & science', description: 'Museum sculptures, historical artefacts and cultural objects.', url: 'https://www.myminifactory.com/scantheworld/', formats: 'STL · OBJ', access: 'Check scan and underlying artwork rights.' },
    { name: 'Three D Scans', category: 'Scans, museums & science', description: 'High-poly scans of classical statues, busts and artefacts.', url: 'https://threedscans.com/', formats: 'STL', access: 'Verify public-domain status for each scan.' },
    { name: 'Open Heritage 3D', category: 'Scans, museums & science', description: 'LiDAR and photogrammetry data for heritage monuments.', url: 'https://openheritage3d.org/data', formats: 'OBJ · PLY · E57 · LAS', access: 'Dataset terms vary; some formats need processing.' },
    { name: 'Smithsonian 3D', category: 'Scans, museums & science', description: 'Museum scans, fossils, spacecraft and historical objects.', url: 'https://3d.si.edu/', formats: 'OBJ · GLB · STL · glTF', access: 'CC0 applies only to objects marked Open Access.' },
    { name: 'NASA 3D Resources', category: 'Scans, museums & science', description: 'Spacecraft, rovers, satellites and planetary science assets.', url: 'https://science.nasa.gov/3d-resources/', formats: 'OBJ · STL · 3DS · BLEND · GLB (varies)', access: 'Follow NASA media guidelines and check third-party credits.' },
    { name: 'NIH 3D', category: 'Scans, museums & science', description: 'Anatomical, medical and molecular 3D models.', url: 'https://3d.nih.gov/', formats: 'STL · OBJ · VRML · X3D', access: 'Check contributor licence and scientific context.' },
    { name: 'Artec 3D Scan Samples', category: 'Scans, museums & science', description: 'Industrial, automotive, anatomical and scanner sample models.', url: 'https://www.artec3d.com/3d-models', formats: 'OBJ · STL · PLY · WRL', access: 'Check sample download and reuse terms.' },

    { name: 'Objaverse', category: 'Robotics, simulation & AI', description: 'Large annotated object collection for AI research and simulation.', url: 'https://objaverse.allenai.org/', formats: 'GLB', access: 'Licence and metadata are object-specific.' },
    { name: 'Google Scanned Objects', category: 'Robotics, simulation & AI', description: 'Scanned objects with simulation and physics assets.', url: 'https://app.gazebosim.org/GoogleResearch/fuel/collections/Scanned%20Objects%20by%20Google%20Research', formats: 'SDF · OBJ · DAE', access: 'Inspect the model and dataset terms.' },
    { name: 'Hugging Face 3D Datasets', category: 'Robotics, simulation & AI', description: 'CAD parts, articulated objects and research datasets.', url: 'https://huggingface.co/datasets?task_categories=task_categories:3d', formats: 'USD · STEP · OBJ · GLB (varies)', access: 'Dataset cards define licence and intended use.' },

    { name: 'Meshy', category: 'AI & parametric models', description: 'AI-generated models and text/image-to-3D community assets.', url: 'https://www.meshy.ai/free-3d-models', formats: 'FBX · OBJ · GLB · STL · BLEND', access: 'Check account export limits and model terms.' },
    { name: 'Sloyd', category: 'AI & parametric models', description: 'Parametric and AI-generated hard-surface and character models.', url: 'https://www.sloyd.ai/free-3d-models', formats: 'GLB · FBX · OBJ · STL', access: 'Check the licence attached to each asset.' },
    { name: 'Tripo Studio', category: 'AI & parametric models', description: 'Community AI-generated characters, props and sculptures.', url: 'https://studio.tripo3d.ai/3d-model-gallery/', formats: 'GLB · FBX · OBJ · STL', access: 'Check account export and model ownership terms.' },

    { name: 'Yeggi', category: 'Model search engines', description: 'Search across multiple 3D-printing model sites.', url: 'https://www.yeggi.com/', formats: 'Search index', access: 'Download from the original source and check its licence.' },
    { name: 'STLFinder', category: 'Model search engines', description: 'Search index for STL and printable CAD files.', url: 'https://www.stlfinder.com/', formats: 'Search index', access: 'Search results are not a licence grant or quality review.' }
  ];

  const categories = ['All categories', ...new Set(sources.map((source) => source.category))];
  let search = $state('');
  let category = $state('All categories');

  let filteredSources = $derived(
    sources.filter((source) => {
      const matchesCategory = category === 'All categories' || source.category === category;
      const term = search.trim().toLowerCase();
      const matchesSearch =
        term.length === 0 ||
        `${source.name} ${source.description} ${source.formats} ${source.access} ${source.category}`
          .toLowerCase()
          .includes(term);
      return matchesCategory && matchesSearch;
    })
  );
</script>

<section class="mt-4 rounded-[20px] border border-white/[0.08] bg-[#17181d] p-4 sm:p-5" aria-labelledby="model-source-browser-heading">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <div>
      <p class="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a99bdf]">Personal-use discovery</p>
      <h2 id="model-source-browser-heading" class="mt-1 text-base font-semibold tracking-[-.03em] text-[#f0edf7]">Explore model sources</h2>
    </div>
    <span class="rounded-full border border-white/10 px-2.5 py-1 text-[10px] tabular-nums text-[#aaa6b7]">{filteredSources.length} of {sources.length} sources</span>
  </div>
  <p class="mt-2 text-xs leading-5 text-[#aaa6b7]">
    Browse free and free-tier model collections, including non-commercial and personal-use licences. Open a source to view its models and download options. Each provider controls its own previews, accounts and downloads.
  </p>
  <div class="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(180px,0.65fr)]">
    <label class="block">
      <span class="sr-only">Search model sources</span>
      <input
        bind:value={search}
        type="search"
        placeholder="Search models, sources or formats…"
        class="min-h-10 w-full rounded-xl border border-white/10 bg-[#101114] px-3 text-xs text-white placeholder:text-[#777382] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c0b1ff]"
      />
    </label>
    <label class="block">
      <span class="sr-only">Filter model sources by category</span>
      <select
        bind:value={category}
        class="min-h-10 w-full rounded-xl border border-white/10 bg-[#101114] px-3 text-xs text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c0b1ff]"
      >
        {#each categories as item}
          <option value={item}>{item}</option>
        {/each}
      </select>
    </label>
  </div>
  {#if filteredSources.length === 0}
    <p class="mt-3 rounded-xl bg-white/[.035] p-3 text-xs text-[#aaa6b7]" role="status">No sources match this search. Try another term or category.</p>
  {:else}
    <ul class="mt-3 grid gap-2 sm:grid-cols-2">
      {#each filteredSources as source (source.name)}
        <li class="flex min-w-0 flex-col rounded-xl border border-white/[.07] bg-white/[.025] p-3">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <h3 class="text-xs font-semibold text-[#eeeaf8]">{source.name}</h3>
              <p class="mt-1 text-[9px] uppercase tracking-[.09em] text-[#a99bdf]">{source.category}</p>
            </div>
          </div>
          <p class="mt-2 text-[10px] leading-4 text-[#aaa6b7]">{source.description}</p>
          <p class="mt-2 text-[9px] leading-4 text-[#d1ccdc]"><span class="font-semibold text-[#aaa6b7]">Formats:</span> {source.formats}</p>
          <p class="mt-1 text-[9px] leading-4 text-[#8e8999]">{source.access}</p>
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            class="mt-3 inline-flex min-h-9 items-center justify-center self-start rounded-lg border border-[#b6a4ff55] bg-[#b6a4ff0d] px-3 text-[10px] font-semibold text-[#d2c8ff] transition hover:border-[#b6a4ff99] hover:bg-[#b6a4ff1b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c0b1ff]"
          >
            View models & download ↗
          </a>
        </li>
      {/each}
    </ul>
  {/if}
  <p class="mt-3 text-[9px] leading-4 text-[#777382]">
    Personal use is not a licence waiver. Follow each creator's terms, attribution requirements and download conditions. MeshSpace does not mirror these third-party files.
  </p>
</section>
