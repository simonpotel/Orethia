using UnrealBuildTool;

public class Climatic : ModuleRules
{
	public Climatic(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
	
		PublicDependencyModuleNames.AddRange(new string[] { 
			"Core", 
			"CoreUObject", 
			"Engine", 
			"InputCore", 
			"EnhancedInput",
			"WebSockets",
			"glTFRuntime"
		});

		PrivateDependencyModuleNames.AddRange(new string[] {  });
	}
}
